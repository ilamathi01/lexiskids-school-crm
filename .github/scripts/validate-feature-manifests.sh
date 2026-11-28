#!/usr/bin/env bash
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
fail=0
for dir in "$ROOT"/.github/features/*; do
  [[ -d "$dir" ]] || continue
  feature="$(basename "$dir")"
  for layer in frontend backend; do
    file="$dir/$layer/source-files.txt"
    [[ -f "$file" ]] || { echo "Missing: $file"; fail=1; }
  done
  [[ -f "$dir/tests/frontend-tests.txt" ]] || { echo "Missing frontend test manifest: $feature"; fail=1; }
  [[ -f "$dir/tests/backend-tests.txt" ]] || { echo "Missing backend test manifest: $feature"; fail=1; }
done
if [[ "$fail" -ne 0 ]]; then exit 1; fi
echo "All feature frontend/backend manifests are present."
