#!/usr/bin/env bash
set -euo pipefail
# Local disposable stack only. Requires a verified Supabase CLI and Docker.
cli=${CAFE_SUPABASE_CLI:?Set CAFE_SUPABASE_CLI to a verified Supabase CLI binary}
workdir=$(mktemp -d /tmp/cafesupabaseciXXXXXXXX)
status_file=$(mktemp)
logfile=$(mktemp)
started=0
cleanup() {
  if [[ $started == 1 ]]; then SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io "$cli" stop --workdir "$workdir" --no-backup >/dev/null 2>&1 || true; fi
  rm -rf "$workdir"; rm -f "$status_file" "$logfile"
}
trap cleanup EXIT
if ss -ltn | grep -Eq ':(54320|54321|54322)[[:space:]]'; then echo 'Supabase test port already in use' >&2; exit 1; fi
"$cli" init --workdir "$workdir" --yes >"$logfile" 2>&1
project_id=$(sed -n 's/^project_id = "\([A-Za-z0-9_-]*\)"/\1/p' "$workdir/supabase/config.toml")
[[ -n "$project_id" ]] || { echo 'Missing local project id' >&2; exit 1; }
started=1
if ! SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io "$cli" start --workdir "$workdir" --exclude realtime,storage-api,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor >"$logfile" 2>&1; then
  echo 'Supabase local stack failed to start; inspect CI runner and image access' >&2
  # Do not emit the log: local status can contain credentials.
  exit 1
fi
"$cli" status --workdir "$workdir" -o env >"$status_file" 2>"$logfile"
python3 tests/supabase-local/check.py "$status_file" "supabase_db_$project_id"
