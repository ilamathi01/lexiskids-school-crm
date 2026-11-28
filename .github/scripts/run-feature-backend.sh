
#!/usr/bin/env bash
set -euo pipefail

FEATURE="${1:?Usage: run-feature-backend.sh <feature>}"

ROOT="$(git rev-parse --show-toplevel)"
MANIFEST="$ROOT/.github/features/$FEATURE/backend/source-files.txt"
TEST_MANIFEST="$ROOT/.github/features/$FEATURE/tests/backend-tests.txt"

cd "$ROOT/backend"

echo "======================================"
echo "Feature backend validation: $FEATURE"
echo "======================================"

if [[ ! -f "$MANIFEST" ]]; then
  echo "ERROR: Backend source manifest not found:"
  echo "$MANIFEST"
  exit 2
fi

while IFS= read -r file; do
  [[ -z "$file" || "$file" == \#* ]] && continue

  if [[ ! -f "src/main/java/com/schoolcrm/$file" ]]; then
    echo "ERROR: Missing backend source file:"
    echo "backend/src/main/java/com/schoolcrm/$file"
    exit 1
  fi
done < "$MANIFEST"

echo "Backend source files verified."

if [[ ! -f "$TEST_MANIFEST" ]]; then
  echo "ERROR: Backend test manifest not found:"
  echo "$TEST_MANIFEST"
  exit 2
fi

mapfile -t TESTS < <(
  grep -vE '^[[:space:]]*(#|$)' "$TEST_MANIFEST" || true
)

if [[ "${#TESTS[@]}" -gt 0 ]]; then
  echo "Backend tests are mapped for '$FEATURE'."
  echo "Running Maven test suite..."

  mvn --batch-mode --no-transfer-progress test
else
  echo "No dedicated backend feature tests mapped for '$FEATURE'."
  echo "The complete backend Maven test suite runs in the main CI workflow."
fi
