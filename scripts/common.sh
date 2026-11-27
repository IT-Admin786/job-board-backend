#!/usr/bin/env bash
# Shared helpers for scripts in this directory. Source it, don't run it:
#   source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

BASE_BRANCH="dev"
REMOTE="origin"
DATA_SOURCE="src/config/typeorm.config.ts"
MIGRATIONS_DIR="src/migrations"

red() { printf '\033[31m%s\033[0m\n' "$*" >&2; }
green() { printf '\033[32m%s\033[0m\n' "$*"; }
