
#!/usr/bin/env bash

set -uo pipefail

ROOT_DIR="$(git rev-parse --show-toplevel)"
cd "$ROOT_DIR"

DIAGNOSTIC_LOG="${RUNNER_TEMP:-/tmp}/lexiskids-diagnostics.log"

mkdir -p "$(dirname "$DIAGNOSTIC_LOG")"
: > "$DIAGNOSTIC_LOG"

log() {
  echo "$1" | tee -a "$DIAGNOSTIC_LOG"
}

run_validation() {
  local step_name="$1"
  shift

  log ""
  log "=== $step_name ==="

  "$@" 2>&1 | tee -a "$DIAGNOSTIC_LOG"
  local command_status=${PIPESTATUS[0]}

  if [ "$command_status" -ne 0 ]; then
    log "FAILED: $step_name (exit code: $command_status)"
    return "$command_status"
  fi

  log "PASSED: $step_name"
}

log "LexisKids validation started"
log "Commit: $(git rev-parse HEAD)"

# Frontend
run_validation \
  "Frontend dependency installation" \
  npm --prefix frontend ci || exit 1

run_validation \
  "Frontend production build" \
  npm --prefix frontend run build || exit 1

# Backend
run_validation \
  "Backend Maven verification" \
  mvn -B -f backend/pom.xml clean verify || {
    log "=== Surefire test reports ==="

    find backend/target/surefire-reports \
      -type f \
      \( -name "*.txt" -o -name "*.xml" \) \
      -print \
      -exec cat {} \; \
      2>&1 | tee -a "$DIAGNOSTIC_LOG"

    exit 1
  }

log ""
log "Validation completed successfully"
