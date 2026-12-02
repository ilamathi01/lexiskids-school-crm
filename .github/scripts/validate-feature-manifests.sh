#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
if command -v node.exe >/dev/null 2>&1; then
  node.exe "$ROOT/.github/scripts/validate-feature-manifests.cjs"
elif command -v node >/dev/null 2>&1; then
  node "$ROOT/.github/scripts/validate-feature-manifests.cjs"
else
  echo "ERROR: Node.js is required to validate JSON manifests"
  exit 127
fi
