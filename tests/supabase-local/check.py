"""Synthetic Supabase Auth/RLS smoke test. Runs only against isolated local CI stack."""
import json
import os
import re
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid

status_file, container = sys.argv[1:]
values = {}
with open(status_file, encoding='utf-8') as f:
    for line in f:
        match = re.match(r'^([A-Z_]+)="?(.*?)"?\s*$', line)
        if match and match.group(1) in ('API_URL', 'ANON_KEY'):
            values[match.group(1)] = match.group(2).strip('"')
base = values.get('API_URL', '').rstrip('/')
key = values.get('ANON_KEY', '')
if not re.fullmatch(r'http://(127\.0\.0\.1|localhost):54321', base) or not key:
    raise SystemExit('Local API URL or anonymous key unavailable; refusing to continue')

def request(path, method='GET', body=None, token=None):
    headers = {'apikey': key, 'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    req = urllib.request.Request(base + path, data=None if body is None else json.dumps(body).encode(), headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=15) as response:
            return response.status, json.loads(response.read() or b'{}')
    except urllib.error.HTTPError as error:
        return error.code, {}

users = []
for prefix in ('a', 'b'):
    email = f'{prefix}-{uuid.uuid4().hex}@example.com'
    password = secrets.token_urlsafe(24)
    code, signup = request('/auth/v1/signup', 'POST', {'email': email, 'password': password})
    if code not in (200, 201) or not signup.get('user', {}).get('id'):
        raise SystemExit(f'Synthetic signup failed: HTTP {code}')
    user_id = str(uuid.UUID(signup['user']['id']))
    code, session = request('/auth/v1/token?grant_type=password', 'POST', {'email': email, 'password': password})
    if code != 200 or not session.get('access_token'):
        raise SystemExit(f'Synthetic sign-in failed: HTTP {code}')
    users.append((user_id, session['access_token']))

# UUIDs validated above; no token, password or real data is included in SQL or output.
sql = f"""
CREATE TABLE public.cafe_rls_smoke (owner_id uuid NOT NULL, label text NOT NULL);
ALTER TABLE public.cafe_rls_smoke ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.cafe_rls_smoke TO anon, authenticated;
CREATE POLICY read_own ON public.cafe_rls_smoke FOR SELECT TO authenticated USING (owner_id = (SELECT auth.uid()));
INSERT INTO public.cafe_rls_smoke VALUES ('{users[0][0]}', 'alpha'), ('{users[1][0]}', 'beta');
NOTIFY pgrst, 'reload schema';
"""
result = subprocess.run(['docker', 'exec', '-i', container, 'psql', '-X', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'postgres'], input=sql, text=True, capture_output=True)
if result.returncode:
    raise SystemExit('Failed to create synthetic RLS table in local database')
for _ in range(30):
    code, rows = request('/rest/v1/cafe_rls_smoke?select=label', token=users[0][1])
    if code == 200:
        break
    time.sleep(0.5)
else:
    raise SystemExit(f'Local PostgREST table unavailable: HTTP {code}')
if rows != [{'label': 'alpha'}]:
    raise SystemExit('RLS did not isolate user A')
code, rows = request('/rest/v1/cafe_rls_smoke?select=label', token=users[1][1])
if code != 200 or rows != [{'label': 'beta'}]:
    raise SystemExit('RLS did not isolate user B')
code, rows = request('/rest/v1/cafe_rls_smoke?select=label')
if code != 200 or rows != []:
    raise SystemExit('Anonymous read was not empty')
code, _ = request('/rest/v1/cafe_rls_smoke', 'POST', {'owner_id': users[0][0], 'label': 'unauthorized'}, token=users[0][1])
if code not in (401, 403):
    raise SystemExit(f'Unauthorized insert was not denied: HTTP {code}')
print('Local Supabase synthetic signup, sign-in, RLS isolation and write denial passed')
