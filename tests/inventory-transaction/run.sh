#!/usr/bin/env bash
set -euo pipefail
# Development-only disposable PostgreSQL, no exposed port and no persistent volume.
# Docker image is content-addressed to make the test reproducible.
image='postgres:17@sha256:2c8b5bd9fc09bfde001dd6a6f7cd19294a20be098d555b64c945a1de8a233a49'
docker_cmd=(env -u DOCKER_HOST -u DOCKER_CONTEXT -u DOCKER_TLS -u DOCKER_TLS_VERIFY -u DOCKER_CERT_PATH docker --host=unix:///var/run/docker.sock)
container="cafe-stock-test-$$"
tmpdir=$(mktemp -d)
cleanup() { "${docker_cmd[@]}" rm -f "$container" >/dev/null 2>&1 || true; rm -rf "$tmpdir"; }
trap cleanup EXIT
"${docker_cmd[@]}" run -d --name "$container" --network none -e POSTGRES_HOST_AUTH_METHOD=trust "$image" >/dev/null
for attempt in {1..40}; do
  if "${docker_cmd[@]}" logs "$container" 2>&1 | grep -q "PostgreSQL init process complete" && "${docker_cmd[@]}" exec "$container" pg_isready -U postgres >/dev/null 2>&1; then break; fi
  if [[ $attempt == 40 ]]; then echo 'PostgreSQL did not start' >&2; exit 1; fi
  sleep 1
done
psql_cmd=("${docker_cmd[@]}" exec -i "$container" psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres)
"${psql_cmd[@]}" < tests/inventory-transaction/prototype.sql >/dev/null
"${psql_cmd[@]}" < tests/inventory-transaction/assertions.sql >/dev/null
# The first transaction holds the stock row while a second request attempts to consume it.
printf "BEGIN; SELECT inventory_experiment.consume('race','first', '{\"milk\":\"0.7\"}'::jsonb); SELECT pg_sleep(2); COMMIT;\n" | "${psql_cmd[@]}" >"$tmpdir/first" 2>&1 &
first_pid=$!
# Wait until the first transaction holds the row lock, not a fixed timing assumption.
for attempt in {1..40}; do
  if "${docker_cmd[@]}" exec "$container" psql -X -U postgres -d postgres -Atc "SELECT EXISTS (SELECT FROM pg_stat_activity WHERE pid <> pg_backend_pid() AND query LIKE '%pg_sleep(2)%' AND state = 'active')" | grep -qx t; then break; fi
  if [[ $attempt == 40 ]]; then echo 'First transaction did not acquire lock' >&2; exit 1; fi
  sleep 0.1
done
if printf "SELECT inventory_experiment.consume('race','second', '{\"milk\":\"0.7\"}'::jsonb);\n" | "${psql_cmd[@]}" >"$tmpdir/second" 2>&1; then
  echo 'Concurrent oversell unexpectedly succeeded' >&2; exit 1
fi
wait "$first_pid" || { cat "$tmpdir/first" >&2; exit 1; }
if ! grep -q 'insufficient or unknown stock' "$tmpdir/second"; then cat "$tmpdir/second" >&2; exit 1; fi
result=$("${docker_cmd[@]}" exec "$container" psql -X -U postgres -d postgres -Atc "SELECT amount::text || ':' || (SELECT count(*) FROM inventory_experiment.movements WHERE branch='race') FROM inventory_experiment.stock WHERE branch='race' AND ingredient='milk'")
[[ "$result" == '0.3:1' ]] || { echo "Unexpected race result: $result" >&2; exit 1; }
# Simultaneous retries with the same key must apply only once.
printf "BEGIN; SELECT inventory_experiment.consume('retry','same', '{\"milk\":\"0.7\"}'::jsonb); SELECT pg_sleep(2); COMMIT;\n" | "${docker_cmd[@]}" exec -i "$container" psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres >"$tmpdir/retry-first" 2>&1 &
retry_pid=$!
for attempt in {1..40}; do
  if "${docker_cmd[@]}" exec "$container" psql -X -U postgres -d postgres -Atc "SELECT EXISTS (SELECT FROM pg_stat_activity WHERE pid <> pg_backend_pid() AND query LIKE '%pg_sleep(2)%' AND state = 'active')" | grep -qx t; then break; fi
  if [[ $attempt == 40 ]]; then echo 'Retry transaction did not acquire lock' >&2; exit 1; fi
  sleep 0.1
done
retry_result=$(printf "SELECT inventory_experiment.consume('retry','same', '{\"milk\":\"0.7\"}'::jsonb);\n" | "${docker_cmd[@]}" exec -i "$container" psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres -At)
wait "$retry_pid" || { cat "$tmpdir/retry-first" >&2; exit 1; }
[[ "$retry_result" == 'already applied' ]] || { echo "Unexpected retry response: $retry_result" >&2; exit 1; }
result=$("${docker_cmd[@]}" exec "$container" psql -X -U postgres -d postgres -Atc "SELECT amount::text || ':' || (SELECT count(*) FROM inventory_experiment.movements WHERE branch='retry') FROM inventory_experiment.stock WHERE branch='retry' AND ingredient='milk'")
[[ "$result" == '0.3:1' ]] || { echo "Unexpected retry result: $result" >&2; exit 1; }
echo 'PostgreSQL prototype checks passed (rollback, retry, branch isolation, concurrency).'
