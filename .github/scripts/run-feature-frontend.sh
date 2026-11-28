
#!/usr/bin/env bash
set -euo pipefail

FEATURE="${1:?Usage: run-feature-frontend.sh <feature>}"

ROOT="$(git rev-parse --show-toplevel)"
MANIFEST="$ROOT/.github/features/$FEATURE/frontend/source-files.txt"
TEST_MANIFEST="$ROOT/.github/features/$FEATURE/tests/frontend-tests.txt"

cd "$ROOT/frontend"

echo "======================================"
echo "Feature frontend validation: $FEATURE"
echo "======================================"

if [[ ! -f "$MANIFEST" ]]; then
  echo "ERROR: Frontend source manifest not found:"
  echo "$MANIFEST"
  exit 2
fi

while IFS= read -r file; do
  [[ -z "$file" || "$file" == \#* ]] && continue

  if [[ ! -f "$file" ]]; then
    echo "ERROR: Missing frontend source file:"
    echo "frontend/$file"
    exit 1
  fi
done < "$MANIFEST"

echo "Frontend source files verified."

if [[ -f "$TEST_MANIFEST" ]]; then
  mapfile -t TESTS < <(
    grep -vE '^[[:space:]]*(#|$)' "$TEST_MANIFEST" || true
  )

  if [[ "${#TESTS[@]}" -gt 0 ]]; then
    echo "Running feature tests:"
    printf '%s\n' "${TESTS[@]}"

    npx vitest run "${TESTS[@]}"
  else
    echo "No dedicated frontend tests mapped for '$FEATURE'."
    echo "The complete frontend test suite runs in the main CI workflow."
  fi
else
  echo "Test manifest not found:"
  echo "$TEST_MANIFEST"
  exit 2
fi
