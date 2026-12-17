#!/usr/bin/env bash
set -euo pipefail
# Uses only a new isolated container; refuses if the fixed test ports are already bound.
image='postgres:17@sha256:2c8b5bd9fc09bfde001dd6a6f7cd19294a20be098d555b64c945a1de8a233a49'
docker_cmd=(env -u DOCKER_HOST -u DOCKER_CONTEXT -u DOCKER_TLS -u DOCKER_TLS_VERIFY -u DOCKER_CERT_PATH docker --host=unix:///var/run/docker.sock)
container="cafe-pos-smoke-$$"
logfile=$(mktemp)
server_pid=''
vite_pid=''
cleanup() { if [[ -n "$vite_pid" ]]; then kill "$vite_pid" 2>/dev/null || true; wait "$vite_pid" 2>/dev/null || true; fi; if [[ -n "$server_pid" ]]; then kill "$server_pid" 2>/dev/null || true; wait "$server_pid" 2>/dev/null || true; fi; "${docker_cmd[@]}" rm -f "$container" >/dev/null 2>&1 || true; rm -f "$logfile"; }
trap cleanup EXIT
if ss -ltn | grep -Eq ':(55432|55433|55434)[[:space:]]'; then echo 'Test port 55432, 55433 or 55434 already in use' >&2; exit 1; fi
"${docker_cmd[@]}" run -d --name "$container" --rm --network bridge -p 127.0.0.1:55432:5432 -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=cafe_pos_demo "$image" >/dev/null
for attempt in {1..60}; do
  if "${docker_cmd[@]}" logs "$container" 2>&1 | grep -q 'PostgreSQL init process complete' && "${docker_cmd[@]}" exec "$container" pg_isready -U postgres >/dev/null 2>&1; then break; fi
  if [[ $attempt == 60 ]]; then echo 'PostgreSQL did not start' >&2; exit 1; fi
  sleep 1
done
CAFE_POS_SYNTHETIC_ONLY=yes node dev/pos-db/server.mjs >"$logfile" 2>&1 & server_pid=$!
for attempt in {1..40}; do
  if curl -fsS http://127.0.0.1:55433/api/demo/menu >/dev/null 2>&1; then break; fi
  if ! kill -0 "$server_pid" 2>/dev/null || [[ $attempt == 40 ]]; then cat "$logfile" >&2; exit 1; fi
  sleep 0.25
done
./node_modules/.bin/vite --host 127.0.0.1 --port 55434 --strictPort --bypass-lock >>"$logfile" 2>&1 & vite_pid=$!
for attempt in {1..40}; do
  if curl -fsS http://127.0.0.1:55434/api/demo/menu >/dev/null 2>&1; then break; fi
  if ! kill -0 "$vite_pid" 2>/dev/null || [[ $attempt == 40 ]]; then cat "$logfile" >&2; exit 1; fi
  sleep 0.25
done
curl -fsS http://127.0.0.1:55434/src/pos/PosDatabaseDemo.tsx | grep -q 'บันทึกบิลทดลอง'
node tests/pos-db/smoke.mjs
node tests/pos-db/browser.mjs
