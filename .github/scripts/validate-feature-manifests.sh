#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
VALIDATOR="$ROOT/.github/scripts/validate-feature-manifests.cjs"

if [[ -f /proc/version ]] && grep -qi microsoft /proc/version; then
  WIN_VALIDATOR="$(wslpath -w "$VALIDATOR")"
  if command -v node.exe >/dev/null 2>&1; then
    node.exe "$WIN_VALIDATOR"
  else
    echo "ERROR: Node.js is required to validate JSON manifests"
    exit 127
  fi
elif command -v node >/dev/null 2>&1; then
  node "$VALIDATOR"
else
  echo "ERROR: Node.js is required to validate JSON manifests"
  exit 127
fi
