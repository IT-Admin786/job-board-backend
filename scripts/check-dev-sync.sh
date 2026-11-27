#!/usr/bin/env bash
# Fails if the current branch is missing any commits from origin/dev.

set -euo pipefail

source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

echo "Fetching $REMOTE/$BASE_BRANCH..."
git fetch --quiet "$REMOTE" "$BASE_BRANCH"

BEHIND=$(git rev-list --count "HEAD..$REMOTE/$BASE_BRANCH")
if [[ "$BEHIND" -gt 0 ]]; then
  red "Your branch is missing $BEHIND commit(s) from $REMOTE/$BASE_BRANCH:"
  git --no-pager log --oneline "HEAD..$REMOTE/$BASE_BRANCH" >&2
  red "Merge $REMOTE/$BASE_BRANCH into your branch first."
  exit 1
fi
green "Branch is up to date with $REMOTE/$BASE_BRANCH."
