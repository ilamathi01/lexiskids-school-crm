
#!/usr/bin/env bash

set -Eeuo pipefail

# -----------------------------------------
# Student Management Daily Cron
# -----------------------------------------

FEATURE_NAME="Student Management"

LOG_DIR=".github/scripts/student-management/logs"

mkdir -p "$LOG_DIR"

LOG_FILE="$LOG_DIR/student-management-${GITHUB_RUN_ID:-local}-${GITHUB_RUN_ATTEMPT:-1}.log"

# Make log file path available to later workflow steps
if [[ -n "${GITHUB_ENV:-}" ]]; then
    echo "LOG_FILE=$LOG_FILE" >> "$GITHUB_ENV"
fi

# Write terminal output to both GitHub Actions
# console and the feature-specific log file
exec > >(tee -a "$LOG_FILE") 2>&1

log() {
    echo "[$(date -u +'%Y-%m-%d %H:%M:%S UTC')] [$FEATURE_NAME] $*"
}

# Log script errors
trap 'exit_code=$?; log "ERROR: Daily script failed with exit code $exit_code"; exit "$exit_code"' ERR

log "Daily script started"
log "Log file: $LOG_FILE"

# -----------------------------------------
# Student Management daily task
# -----------------------------------------

log "Executing Student Management daily task"

# Add the actual Student Management daily operation here.
# Keep this script limited to Student Management functionality.
# Do not add Attendance, Fees, or other feature operations.

log "Student Management daily task completed successfully"

# -----------------------------------------
# Finish
# -----------------------------------------

log "Daily script finished"
log "Status: SUCCESS"
