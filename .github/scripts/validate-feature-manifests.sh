#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
VALIDATOR="$ROOT/.github/scripts/validate-feature-manifests.cjs"

if [[ -f /proc/version ]] && grep -qi microsoft /proc/version; then
  WIN_VALIDATOR="$(wslpath -w "$VALIDATOR")"
  WIN_TEST="$(wslpath -w "$ROOT/.github/scripts/validate-feature-manifests.test.cjs")"
  if command -v node.exe >/dev/null 2>&1; then
    node.exe --test "$WIN_TEST"
    node.exe "$WIN_VALIDATOR"
  else
    echo "ERROR: Node.js is required to validate JSON manifests"
    exit 127
  fi
elif command -v node >/dev/null 2>&1; then
  node --test "$ROOT/.github/scripts/validate-feature-manifests.test.cjs"
  node "$VALIDATOR"
else
  echo "ERROR: Node.js is required to validate JSON manifests"
  exit 127
fi
