#!/bin/bash
set -eu
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
WORKFLOWS="$ROOT/.github/workflows"
[[ -d "$WORKFLOWS" ]] || { echo "ERROR: workflows directory missing"; exit 1; }

if command -v python >/dev/null 2>&1 && python -c 'import yaml' >/dev/null 2>&1; then
  python - "$WORKFLOWS" <<'PY'
import glob
import sys
import yaml

workflows = glob.glob(sys.argv[1] + "/*.yml") + glob.glob(sys.argv[1] + "/*.yaml")
for workflow in workflows:
    with open(workflow, "r", encoding="utf-8") as handle:
        document = yaml.safe_load(handle)
    if not isinstance(document, dict):
        raise SystemExit(f"ERROR: workflow is not a YAML mapping: {workflow}")
print("GitHub Actions YAML syntax validation passed.")
PY
else
  for workflow in "$WORKFLOWS"/*.yml "$WORKFLOWS"/*.yaml; do
    [[ -f "$workflow" ]] || continue
    [[ -s "$workflow" ]] || { echo "ERROR: empty workflow: $workflow"; exit 1; }
    grep -Eq '^[[:alnum:]-]+:' "$workflow" || { echo "ERROR: invalid workflow structure: $workflow"; exit 1; }
  done
  echo "GitHub Actions workflow structure validation passed (PyYAML unavailable)."
fi
