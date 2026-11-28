
#!/usr/bin/env bash

set -euo pipefail

# --------------------------------------------------
# Feature-wise Frontend Test Runner
# Usage:
#   bash .github/scripts/run-feature-frontend.sh <feature>
# Example:
#   bash .github/scripts/run-feature-frontend.sh expenses
# --------------------------------------------------

FEATURE="${1:-}"

if [[ -z "$FEATURE" ]]; then
  echo "ERROR: Feature name is required."
  echo "Usage: bash .github/scripts/run-feature-frontend.sh <feature>"
  exit 1
fi

ROOT="$(git rev-parse --show-toplevel)"
FRONTEND_DIR="$ROOT/frontend"
FEATURE_DIR="$ROOT/.github/features/$FEATURE/frontend"
SOURCE_MANIFEST="$FEATURE_DIR/source-files.txt"
TEST_MANIFEST="$FEATURE_DIR/test-files.txt"

echo "=========================================="
echo "Frontend Feature Validation: $FEATURE"
echo "=========================================="

# Validate frontend directory
if [[ ! -d "$FRONTEND_DIR" ]]; then
  echo "ERROR: Frontend directory not found: $FRONTEND_DIR"
  exit 1
fi

# Validate feature configuration directory
if [[ ! -d "$FEATURE_DIR" ]]; then
  echo "ERROR: Feature frontend directory not found: $FEATURE_DIR"
  exit 1
fi

# Validate source manifest
if [[ ! -f "$SOURCE_MANIFEST" ]]; then
  echo "ERROR: Source manifest not found: $SOURCE_MANIFEST"
  exit 1
fi

# Validate test manifest
if [[ ! -f "$TEST_MANIFEST" ]]; then
  echo "ERROR: Test manifest not found: $TEST_MANIFEST"
  exit 1
fi

cd "$FRONTEND_DIR"

# Install dependencies if node_modules is missing
if [[ ! -d "node_modules" ]]; then
  echo "Installing frontend dependencies..."
  npm ci
fi

# Validate feature source files
echo
echo "Checking feature source files..."

while IFS= read -r file || [[ -n "$file" ]]; do
  # Skip blank lines and comments
  [[ -z "$file" || "$file" =~ ^[[:space:]]*# ]] && continue

  if [[ ! -f "$ROOT/$file" ]]; then
    echo "ERROR: Feature source file not found: $file"
    exit 1
  fi

  echo "OK: $file"
done < "$SOURCE_MANIFEST"

# Validate and run feature test files
echo
echo "Checking feature test files..."

TEST_FILES=()

while IFS= read -r file || [[ -n "$file" ]]; do
  # Skip blank lines and comments
  [[ -z "$file" || "$file" =~ ^[[:space:]]*# ]] && continue

  if [[ ! -f "$ROOT/$file" ]]; then
    echo "ERROR: Feature test file not found: $file"
    exit 1
  fi

  echo "OK: $file"
  TEST_FILES+=("$file")
done < "$TEST_MANIFEST"

if [[ "${#TEST_FILES[@]}" -eq 0 ]]; then
  echo "ERROR: No test files configured for feature: $FEATURE"
  exit 1
fi

# Convert repository-relative paths into frontend-relative paths
VITEST_FILES=()

for file in "${TEST_FILES[@]}"; do
  if [[ "$file" == frontend/* ]]; then
    VITEST_FILES+=("${file#frontend/}")
  else
    echo "ERROR: Test file must be inside frontend/: $file"
    exit 1
  fi
done

echo
echo "Running Vitest for feature: $FEATURE"
echo "Test files:"
printf '  - %s\n' "${VITEST_FILES[@]}"

npx vitest run "${VITEST_FILES[@]}"

echo
echo "SUCCESS: Frontend feature validation passed: $FEATURE"
