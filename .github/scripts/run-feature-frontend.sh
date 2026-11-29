#!/usr/bin/env bash
set -euo pipefail
FEATURE="${1:-}"
if [[ -z "$FEATURE" ]]; then echo "Usage: bash .github/scripts/run-feature-frontend.sh <feature>"; exit 2; fi
ROOT="$(git rev-parse --show-toplevel)"
FRONTEND="$ROOT/frontend"
CONFIG="$ROOT/.github/features/$FEATURE/frontend"
MANIFEST="$CONFIG/test-files.txt"
[[ -d "$FRONTEND" ]] || { echo "ERROR: frontend directory missing"; exit 1; }
[[ -f "$MANIFEST" ]] || { echo "ERROR: test manifest missing for $FEATURE"; exit 1; }
cd "$FRONTEND"
[[ -d node_modules ]] || npm ci
tests=()
while IFS= read -r file || [[ -n "$file" ]]; do
  [[ -z "$file" || "$file" =~ ^[[:space:]]*# ]] && continue
  [[ "$file" == frontend/* ]] || { echo "ERROR: expected frontend-relative repo path: $file"; exit 1; }
  [[ -f "$ROOT/$file" ]] || { echo "ERROR: missing test file: $file"; exit 1; }
  tests+=("${file#frontend/}")
done < "$MANIFEST"
if [[ ${#tests[@]} -eq 0 ]]; then
  echo "NOTICE: No dedicated frontend tests mapped for '$FEATURE'. Running lint and build only; feature functional coverage is not established."
  npm run lint
  npm run build
  exit 0
fi
npx vitest run "${tests[@]}"
