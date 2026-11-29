#!/usr/bin/env bash
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
exec bash "$ROOT/.github/scripts/run-feature-backend.sh" "parents-classes-tuition"
