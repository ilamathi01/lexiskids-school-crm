
#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(git rev-parse --show-toplevel)"
cd "$ROOT_DIR"

DIAGNOSTIC_LOG="${RUNNER_TEMP:-/tmp}/lexiskids-diagnostics.log"

echo "LexisKids validation started"

{
  echo "=== Frontend validation ==="
  cd frontend
  npm ci
  npm run build

  echo "=== Backend validation ==="
  cd "$ROOT_DIR/backend"
  mvn -B clean verify
} 2>&1 | tee "$DIAGNOSTIC_LOG"

echo "Validation completed successfully"
