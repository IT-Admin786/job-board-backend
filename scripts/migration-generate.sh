#!/usr/bin/env bash
# Generates a TypeORM migration after checking that:
#   1. the current branch has every commit from origin/dev merged in
#   2. the database has no pending (unrun) migrations
#
# Usage: npm run migration:generate -- <migration-name> [typeorm options...]
#   e.g. npm run migration:generate -- add-job-tags  (bare name only, no path)
#        npm run migration:generate -- add-job-tags --dryrun
# Anything after the name is passed to typeorm migration:generate as is
# (--pretty, --dryrun, --check, --timestamp, ...).

set -euo pipefail

source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

if [[ $# -lt 1 || -z "${1:-}" ]]; then
  red "Missing migration name."
  echo "Usage: npm run migration:generate -- <migration-name> [typeorm options...]" >&2
  exit 1
fi

if [[ "$1" == */* ]]; then
  red "Pass a bare migration name, not a path (e.g. add-job-tags)."
  exit 1
fi

NAME="$MIGRATIONS_DIR/$1"
shift

cd "$(git rev-parse --show-toplevel)"

# 1. Make sure the branch is up to date with dev.
bash scripts/check-dev-sync.sh

# 2. Make sure every existing migration has been run.
echo "Checking for pending migrations..."
# Transpile only: listing migrations doesn't need a type-check of the whole
# project, which is what makes this step slow.
if ! SHOW_OUTPUT=$(TS_NODE_TRANSPILE_ONLY=true npm run --silent typeorm -- -d "$DATA_SOURCE" migration:show 2>&1); then
  red "Could not check migration status:"
  echo "$SHOW_OUTPUT" >&2
  exit 1
fi

PENDING=$(grep -F '[ ]' <<<"$SHOW_OUTPUT" || true)
if [[ -n "$PENDING" ]]; then
  red "There are migrations that have not been run:"
  echo "$PENDING" >&2
  red "Run them first with: npm run migration:run"
  exit 1
fi
green "No pending migrations."

# 3. Generate.
npm run --silent typeorm -- -d "$DATA_SOURCE" migration:generate "$NAME" "$@"
