#!/usr/bin/env bash
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
for dir in "$ROOT"/.github/features/*; do
  [[ -d "$dir/frontend" && -d "$dir/backend" ]] || continue
  feature="$(basename "$dir")"
  echo
  echo "######## FEATURE: $feature ########"
  "$ROOT/.github/scripts/run-feature-frontend.sh" "$feature"
  "$ROOT/.github/scripts/run-feature-backend.sh" "$feature"
done
