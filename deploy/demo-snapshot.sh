#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
compose=(docker compose -f docker-compose.prod.yml)
name=${1-initial}
[[ $# -le 1 && $name =~ ^[a-zA-Z0-9_-]+$ ]] || { echo "Invalid snapshot name" >&2; exit 1; }
root="$PWD/deploy/snapshots"
mkdir -p "$root"
[[ ! -e "$root/$name" ]] || { echo "Snapshot already exists: $name" >&2; exit 1; }
stage=$(mktemp -d "$root/.snapshot.XXXXXXXX")
trap 'rm -rf -- "$stage"' EXIT

"${compose[@]}" exec -T db sh -ec 'exec pg_dump -Fc -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > "$stage/database.dump"
"${compose[@]}" run --rm --no-deps -T --user 0 -v "$stage:/snapshot" --entrypoint sh api -ec \
    'tar -cf /snapshot/uploads.tar -C "$UPLOAD_DIR" .'
mv -T "$stage" "$root/$name"
echo "Created snapshot: $name"
