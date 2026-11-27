#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

echo "===== Frontend validation ====="
if [[ -f frontend/package-lock.json ]]; then
  cd frontend
  npm ci
  npm run lint --if-present
  npm run typecheck --if-present
  npm test -- --run
  npm run build
  cd "$ROOT_DIR"
else
  echo "ERROR: frontend/package-lock.json not found"
  exit 1
fi

echo "===== Backend validation ====="
if [[ -f backend/pom.xml ]]; then
  cd backend
  ./mvnw -B -ntp clean verify
  cd "$ROOT_DIR"
else
  echo "ERROR: backend/pom.xml not found"
  exit 1
fi

echo "===== All validations passed ====="
