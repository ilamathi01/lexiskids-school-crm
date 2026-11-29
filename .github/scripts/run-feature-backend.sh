#!/usr/bin/env bash
set -euo pipefail
FEATURE="${1:-}"
if [[ -z "$FEATURE" ]]; then echo "Usage: bash .github/scripts/run-feature-backend.sh <feature>"; exit 2; fi
ROOT="$(git rev-parse --show-toplevel)"
BACKEND="$ROOT/backend"
CONFIG="$ROOT/.github/features/$FEATURE/backend"
[[ -d "$BACKEND" ]] || { echo "ERROR: backend directory missing"; exit 1; }
[[ -d "$CONFIG" ]] || { echo "ERROR: backend feature config missing for $FEATURE"; exit 1; }
cd "$BACKEND"
echo "Backend tests for feature: $FEATURE"
echo "NOTE: This repository currently has limited backend test coverage. Maven executes available backend tests; it does not prove feature-specific behavior until dedicated tests are added."
if [[ -f mvnw ]]; then bash ./mvnw test
elif command -v mvn >/dev/null 2>&1; then mvn test
else echo "ERROR: Maven wrapper and Maven are unavailable"; exit 1; fi
