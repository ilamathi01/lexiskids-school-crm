#!/bin/bash
set -eu
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
FEATURE="${1:-}"
if [[ -z "$FEATURE" ]]; then echo "Usage: bash .github/scripts/run-integration-tests.sh <feature>"; exit 2; fi
PLAN="$ROOT/.github/features/$FEATURE/integration/test-plan.md"
[[ -f "$PLAN" ]] || { echo "ERROR: integration test plan missing for $FEATURE"; exit 1; }
grep -qiE 'not available|blocked|no implementation' "$PLAN" && {
  echo "NOTICE: Integration coverage for '$FEATURE' is explicitly unavailable or blocked.";
  exit 0
}
echo "Integration test plan exists for '$FEATURE', but this script requires executable contract tests before it can report PASS."
exit 1
