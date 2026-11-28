
#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

# -----------------------------------------
# Frontend validation
# -----------------------------------------
echo "===== Frontend validation ====="

if [[ ! -f frontend/package.json ]]; then
  echo "ERROR: frontend/package.json not found"
  exit 1
fi

if [[ ! -f frontend/package-lock.json ]]; then
  echo "ERROR: frontend/package-lock.json not found"
  exit 1
fi

cd frontend

echo "Installing frontend dependencies..."
npm ci

echo "Running frontend lint..."
npm run lint --if-present

echo "Running frontend type check..."
npm run typecheck --if-present

echo "Running frontend tests..."
if npm run | grep -qE '^[[:space:]]*test([[:space:]]|$)'; then
  CI=true npm test -- --run
else
  echo "WARNING: No frontend test script configured. Skipping tests."
fi

echo "Building frontend..."
npm run build

cd "$ROOT_DIR"

# -----------------------------------------
# Backend validation
# -----------------------------------------
echo "===== Backend validation ====="

if [[ ! -f backend/pom.xml ]]; then
  echo "ERROR: backend/pom.xml not found"
  exit 1
fi

if [[ ! -f backend/mvnw ]]; then
  echo "ERROR: backend/mvnw not found"
  exit 1
fi

cd backend

echo "Running Maven validation..."
chmod +x ./mvnw
./mvnw --batch-mode --no-transfer-progress clean verify

cd "$ROOT_DIR"

# -----------------------------------------
# Validation completed
# -----------------------------------------
echo "===== All validations passed ====="
