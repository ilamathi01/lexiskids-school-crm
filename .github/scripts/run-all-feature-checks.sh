#!/usr/bin/env bash
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
for config in "$ROOT"/.github/features/*; do
  [[ -d "$config" ]] || continue
  feature="$(basename "$config")"
  echo "========== $feature =========="
  if [[ -f "$config/frontend/test-files.txt" ]]; then
    bash "$ROOT/.github/scripts/run-feature-frontend.sh" "$feature"
  fi
  if [[ -d "$config/backend" ]]; then
    bash "$ROOT/.github/scripts/run-feature-backend.sh" "$feature"
  fi
done
