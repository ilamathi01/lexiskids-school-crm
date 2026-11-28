
#!/usr/bin/env bash
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"

for dir in "$ROOT"/.github/features/*; do
  [[ -d "$dir/frontend" && -d "$dir/backend" ]] || continue

  feature="$(basename "$dir")"

  echo
  echo "######################################"
  echo "FEATURE: $feature"
  echo "######################################"

  bash "$ROOT/.github/scripts/run-feature-frontend.sh" "$feature"
  bash "$ROOT/.github/scripts/run-feature-backend.sh" "$feature"
done

echo
echo "All feature checks completed."
