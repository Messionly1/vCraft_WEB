#!/usr/bin/env bash
set -euo pipefail
SECONDS=0
cd "$(dirname "$0")/.."
compose=(docker compose -f docker-compose.prod.yml)
name=${1-initial}
[[ $# -le 1 && $name =~ ^[a-zA-Z0-9_-]+$ ]] || { echo "Invalid snapshot name" >&2; exit 1; }
snapshot="$PWD/deploy/snapshots/$name"
[[ -s "$snapshot/database.dump" && -s "$snapshot/uploads.tar" ]] || { echo "Missing or incomplete snapshot: $name" >&2; exit 1; }

"${compose[@]}" stop api web
"${compose[@]}" exec -T db sh -ec 'exec psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
    <<< 'SET client_min_messages = warning; DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public AUTHORIZATION pg_database_owner;'
"${compose[@]}" exec -T db sh -ec 'exec pg_restore --clean --if-exists --no-owner --single-transaction -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$snapshot/database.dump"
"${compose[@]}" run --rm --no-deps -T --user 0 -v "$snapshot:/snapshot:ro" --entrypoint sh api -ec \
    'cd "${UPLOAD_DIR:?}"; find . -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +; tar -xf /snapshot/uploads.tar'
"${compose[@]}" exec -T redis redis-cli -e FLUSHALL
"${compose[@]}" up -d --wait api web
url=$("${compose[@]}" exec -T api printenv PUBLIC_BASE_URL)
curl -fsS --retry 5 --retry-connrefused "${url%/}/api/v1/health"
printf '\nRestored %s in %d seconds.\n' "$name" "$SECONDS"
