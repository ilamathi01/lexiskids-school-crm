#!/usr/bin/env bash
set -euo pipefail
FEATURE="${1:?Usage: run-feature-frontend.sh <feature>}"
ROOT="$(git rev-parse --show-toplevel)"
MANIFEST="$ROOT/.github/features/$FEATURE/frontend/source-files.txt"
TEST_MANIFEST="$ROOT/.github/features/$FEATURE/tests/frontend-tests.txt"
cd "$ROOT/frontend"

echo "=== Feature frontend validation: $FEATURE ==="
if [[ ! -f "$MANIFEST" ]]; then echo "Missing frontend source manifest: $MANIFEST" >&2; exit 2; fi
while IFS= read -r file; do
  [[ -z "$file" || "$file" == \#* ]] && continue
  if [[ ! -f "$file" ]]; then echo "Missing source file: frontend/$file" >&2; exit 1; fi
done < "$MANIFEST"
echo "Frontend source files exist."

if [[ -f "$TEST_MANIFEST" ]] && grep -qvE '^(\s*#|\s*$)' "$TEST_MANIFEST"; then
  mapfile -t TESTS < <(grep -vE '^(\s*#|\s*$)' "$TEST_MANIFEST")
  echo "Running feature-specific existing tests: ${TESTS[*]}"
  npx vitest run "${TESTS[@]}"
else
  echo "No dedicated frontend test file currently mapped for '$FEATURE'."
  echo "The full frontend test suite is run by .github/workflows/crm-test-suite.yml."
fi
