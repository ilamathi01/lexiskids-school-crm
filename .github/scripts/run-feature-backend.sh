#!/usr/bin/env bash
set -euo pipefail
FEATURE="${1:?Usage: run-feature-backend.sh <feature>}"
ROOT="$(git rev-parse --show-toplevel)"
MANIFEST="$ROOT/.github/features/$FEATURE/backend/source-files.txt"
TEST_MANIFEST="$ROOT/.github/features/$FEATURE/tests/backend-tests.txt"
cd "$ROOT/backend"

echo "=== Feature backend validation: $FEATURE ==="
if [[ ! -f "$MANIFEST" ]]; then echo "Missing backend source manifest: $MANIFEST" >&2; exit 2; fi
while IFS= read -r file; do
  [[ -z "$file" || "$file" == \#* ]] && continue
  if [[ ! -f "src/main/java/com/schoolcrm/$file" ]]; then
    echo "Missing backend source file: backend/src/main/java/com/schoolcrm/$file" >&2; exit 1
  fi
done < "$MANIFEST"
echo "Backend source files exist."

if [[ -f "$TEST_MANIFEST" ]] && grep -qvE '^(\s*#|\s*$)' "$TEST_MANIFEST"; then
  echo "Running backend test suite because this feature is mapped to existing backend tests."
  mvn --batch-mode --no-transfer-progress test
else
  echo "No dedicated backend feature test currently mapped for '$FEATURE'."
  echo "The full backend Maven test suite is run by .github/workflows/crm-test-suite.yml."
fi
