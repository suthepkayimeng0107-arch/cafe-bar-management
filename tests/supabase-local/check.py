"""Synthetic Supabase Auth/RLS smoke test. Runs only against isolated local CI stack."""
import json
import os
import tempfile
from concurrent.futures import ThreadPoolExecutor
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
credentials = []
for prefix in ('a', 'b', 'browser'):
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
    credentials.append({'email': email, 'password': password})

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

# Test-only POS schema: intentionally separate from production migrations.
pos_schema = open('tests/supabase-local/pos-prototype.sql', encoding='utf-8').read()
branch_a, branch_b, branch_browser = str(uuid.uuid4()), str(uuid.uuid4()), str(uuid.uuid4())
fixtures = f"""
INSERT INTO public.cafe_test_members VALUES ('{branch_a}', '{users[0][0]}', true), ('{branch_b}', '{users[1][0]}', false), ('{branch_browser}', '{users[2][0]}', true);
INSERT INTO public.cafe_test_items VALUES ('{branch_a}', 'coffee', 'กาแฟตัวอย่าง', 7500, 3), ('{branch_a}', 'tea', 'ชาตัวอย่าง', 6000, 2), ('{branch_b}', 'coffee', 'สาขาทดลอง', 8000, 9), ('{branch_browser}', 'coffee', 'กาแฟทดสอบ Supabase', 7500, 2);
NOTIFY pgrst, 'reload schema';
"""
result = subprocess.run(['docker', 'exec', '-i', container, 'psql', '-X', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'postgres'], input=pos_schema + fixtures, text=True, capture_output=True)
if result.returncode:
    raise SystemExit('Failed to create isolated POS prototype schema')
for _ in range(30):
    code, data = request('/rest/v1/cafe_test_items?select=id,stock', token=users[0][1])
    if code == 200:
        break
    time.sleep(0.5)
else:
    raise SystemExit(f'POS prototype schema unavailable: HTTP {code}')
if code != 200 or {x['id'] for x in data} != {'coffee', 'tea'}:
    raise SystemExit('Branch A item visibility is incorrect')
code, data = request('/rest/v1/cafe_test_items?select=id,stock', token=users[1][1])
if code != 200 or data != [{'id': 'coffee', 'stock': 9}]:
    raise SystemExit('Branch B item visibility is incorrect')
request_id = str(uuid.uuid4())
payload = {'p_branch': branch_a, 'p_request': request_id, 'p_payment': 'cash', 'p_items': {'coffee': 1}}
code, result = request('/rest/v1/rpc/cafe_test_checkout', 'POST', payload, users[0][1])
if code != 200 or result.get('totalSatang') != 7500 or result.get('replayed') is not False:
    raise SystemExit(f'POS prototype checkout failed: HTTP {code}')
code, result = request('/rest/v1/rpc/cafe_test_checkout', 'POST', payload, users[0][1])
if code != 200 or result.get('replayed') is not True:
    raise SystemExit('POS prototype retry failed')
conflict = dict(payload, p_items={'coffee': 2})
code, _ = request('/rest/v1/rpc/cafe_test_checkout', 'POST', conflict, users[0][1])
if code < 400:
    raise SystemExit('POS prototype accepted a conflicting idempotency request')
code, _ = request('/rest/v1/rpc/cafe_test_checkout', 'POST', dict(payload, p_request=str(uuid.uuid4())), users[1][1])
if code not in (401, 403):
    raise SystemExit(f'Cross-branch checkout not denied: HTTP {code}')
code, _ = request('/rest/v1/rpc/cafe_test_checkout', 'POST', dict(payload, p_branch=branch_b, p_request=str(uuid.uuid4())), users[1][1])
if code not in (401, 403):
    raise SystemExit(f'Non-seller checkout not denied: HTTP {code}')
code, _ = request('/rest/v1/rpc/cafe_test_checkout', 'POST', payload)
if code not in (401, 403):
    raise SystemExit(f'Anonymous checkout not denied: HTTP {code}')
code, _ = request('/rest/v1/cafe_test_items', 'POST', {'branch_id': branch_a, 'id': 'fake', 'name': 'fake', 'price_satang': 1, 'stock': 100}, users[0][1])
if code not in (401, 403):
    raise SystemExit(f'Direct item write not denied: HTTP {code}')
# Tea is sufficient but coffee is not: no partial sale or tea deduction may remain.
failed_id = str(uuid.uuid4())
code, _ = request('/rest/v1/rpc/cafe_test_checkout', 'POST', {'p_branch': branch_a, 'p_request': failed_id, 'p_payment': 'cash', 'p_items': {'coffee': 3, 'tea': 1}}, users[0][1])
if code < 400:
    raise SystemExit('Insufficient stock checkout unexpectedly succeeded')
code, items = request('/rest/v1/cafe_test_items?select=id,stock', token=users[0][1])
if code != 200 or {i['id']: i['stock'] for i in items} != {'coffee': 2, 'tea': 2}:
    raise SystemExit('Failed checkout changed stock')
code, sales = request('/rest/v1/cafe_test_sales?select=id', token=users[1][1])
if code != 200 or sales != []:
    raise SystemExit('Cross-branch sale history exposed')
# Different checkouts compete for the last two units: at most one can commit.
def competing_sale(_):
    return request('/rest/v1/rpc/cafe_test_checkout', 'POST', {'p_branch': branch_a, 'p_request': str(uuid.uuid4()), 'p_payment': 'cash', 'p_items': {'coffee': 2}}, users[0][1])[0]
with ThreadPoolExecutor(max_workers=2) as executor:
    results = list(executor.map(competing_sale, range(2)))
if sum(code == 200 for code in results) != 1 or any(code != 200 and code < 400 for code in results):
    raise SystemExit('Concurrent checkout did not reject overselling')
code, items = request('/rest/v1/cafe_test_items?select=id,stock', token=users[0][1])
if code != 200 or {i['id']: i['stock'] for i in items} != {'coffee': 0, 'tea': 2}:
    raise SystemExit('Concurrent checkout resulted in incorrect stock')
# Grant user B test-only sell access to branch A, then try reusing A's request id.
permission_sql = f"""
INSERT INTO public.cafe_test_members (branch_id,user_id,can_sell) VALUES ('{branch_a}', '{users[1][0]}', true);
"""
result = subprocess.run(['docker', 'exec', '-i', container, 'psql', '-X', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'postgres'], input=permission_sql, text=True, capture_output=True)
if result.returncode:
    raise SystemExit('Failed to set test-only membership')
code, _ = request('/rest/v1/rpc/cafe_test_checkout', 'POST', payload, users[1][1])
if code < 400:
    raise SystemExit('Different actor reused another user request')
# Revoke only sale permission; even the prior idempotency key must not bypass it.
permission_sql = f"UPDATE public.cafe_test_members SET can_sell=false WHERE branch_id='{branch_a}' AND user_id='{users[0][0]}';"
result = subprocess.run(['docker', 'exec', '-i', container, 'psql', '-X', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'postgres'], input=permission_sql, text=True, capture_output=True)
if result.returncode:
    raise SystemExit('Failed to revoke test-only sale permission')
code, _ = request('/rest/v1/rpc/cafe_test_checkout', 'POST', payload, users[0][1])
if code not in (401, 403):
    raise SystemExit(f'Revoked user replay was not denied: HTTP {code}')
# Remove membership entirely; existing unexpired token must not retain branch access.
permission_sql = f"DELETE FROM public.cafe_test_members WHERE branch_id='{branch_a}' AND user_id='{users[0][0]}';"
result = subprocess.run(['docker', 'exec', '-i', container, 'psql', '-X', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'postgres'], input=permission_sql, text=True, capture_output=True)
if result.returncode:
    raise SystemExit('Failed to remove test-only membership')
code, rows = request('/rest/v1/cafe_test_items?select=id,stock', token=users[0][1])
if code != 200 or rows != []:
    raise SystemExit('Removed membership retained branch read access')
code, _ = request('/rest/v1/rpc/cafe_test_checkout', 'POST', dict(payload, p_request=str(uuid.uuid4())), users[0][1])
if code not in (401, 403):
    raise SystemExit(f'Removed membership checkout not denied: HTTP {code}')
print('Supabase POS prototype: branch isolation, permission denial, atomic checkout, retry and concurrency passed')

# Start Vite only for this isolated test. Credentials remain in a private temporary file.
credential_file = tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', delete=False)
vite = None
try:
    os.chmod(credential_file.name, 0o600)
    json.dump(credentials[2], credential_file)
    credential_file.close()
    test_env = os.environ.copy()
    test_env.update({'VITE_SUPABASE_URL': base, 'VITE_SUPABASE_PUBLISHABLE_KEY': key, 'VITE_SUPABASE_POS_EXPERIMENT': 'true', 'CAFE_TEST_CREDENTIALS': credential_file.name})
    vite = subprocess.Popen(['./node_modules/.bin/vite', '--host', '127.0.0.1', '--port', '55434', '--strictPort', '--bypass-lock'], env=test_env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(60):
        if vite.poll() is not None:
            raise SystemExit('Vite test server failed to start')
        try:
            with urllib.request.urlopen('http://127.0.0.1:55434/', timeout=2) as response:
                if response.status == 200:
                    break
        except urllib.error.URLError:
            time.sleep(0.25)
    else:
        raise SystemExit('Vite test server did not become ready')
    result = subprocess.run(['node', 'tests/supabase-local/browser.mjs'], env=test_env, capture_output=True, text=True, timeout=90)
    if result.returncode:
        # Browser output may contain synthetic credentials; do not print it.
        raise SystemExit('Supabase POS browser integration failed')
    code, browser_sales = request('/rest/v1/cafe_test_sales?select=id,total_satang', token=users[2][1])
    if code != 200 or len(browser_sales) != 2 or any(sale['total_satang'] != 7500 for sale in browser_sales):
        raise SystemExit('Browser retry or new sale created duplicate or missing sale')
    code, browser_items = request('/rest/v1/cafe_test_items?select=id,stock', token=users[2][1])
    if code != 200 or browser_items != [{'id': 'coffee', 'stock': 0}]:
        raise SystemExit('Browser retry or new sale resulted in incorrect stock')
    print('Supabase POS browser lost-response, retry and subsequent sale passed: two sales')
finally:
    credential_file.close()
    os.unlink(credential_file.name)
    if vite is not None:
        vite.terminate()
        try:
            vite.wait(timeout=10)
        except subprocess.TimeoutExpired:
            vite.kill()
            vite.wait()
