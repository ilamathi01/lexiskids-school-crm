#!/usr/bin/env bash
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
FEATURES="$ROOT/.github/features"
[[ -d "$FEATURES" ]] || { echo "ERROR: features directory missing"; exit 1; }
fail=0
while IFS= read -r manifest; do
  while IFS= read -r path || [[ -n "$path" ]]; do
    [[ -z "$path" || "$path" =~ ^[[:space:]]*# ]] && continue
    if [[ ! -f "$ROOT/$path" ]]; then echo "ERROR: $manifest references missing file: $path"; fail=1; fi
  done < "$manifest"
done < <(find "$FEATURES" -name 'test-files.txt' -o -name 'source-files.txt')
if [[ $fail -ne 0 ]]; then exit 1; fi
echo "Feature manifest validation passed."
