#!/usr/bin/env bash
# LexisKids CRM - production deploy, run ON the EC2 host as root via AWS SSM (called by Jenkins).
# Jenkins uploads the release + this script to S3 and passes presigned URLs, so the
# instance needs no AWS CLI and no extra IAM permissions.
#
# Usage: ec2-deploy.sh <release-url> <release-sha256> <release-key> <commit-id>
#
# Production layout (already set up on the server):
#   /home/ubuntu/lexiskids-school-crm/services/<service>.jar   5 Spring Boot services
#   /home/ubuntu/lexiskids-school-crm/frontend/.output         TanStack Start (Node) frontend
#   /etc/lexiskids/services.env                                DB/JWT/mail/S3 secrets (never from CI)
#   systemd: lexiskids-{auth-service,academic-service,finance-service,hr-reporting-service,api-gateway,frontend}
#   PostgreSQL db school_crm, schemas auth_service / academic_service / finance_service / hr_service
set -Eeuo pipefail

RELEASE_URL="${1:?release URL required}"
RELEASE_SHA="${2:?release sha256 required}"
RELEASE_KEY="${3:?release key required}"
COMMIT_ID="${4:?commit id required}"

APP_ROOT="/home/ubuntu/lexiskids-school-crm"
SVC_DIR="$APP_ROOT/services"
FRONTEND_DIR="$APP_ROOT/frontend"
BACKUP_DIR="/home/ubuntu/lexiskids-backups"
DB_NAME="school_crm"
KEEP_BACKUPS=7
SERVICES="auth-service academic-service finance-service hr-reporting-service api-gateway"
declare -A PORT=([auth-service]=8081 [academic-service]=8082 [finance-service]=8083 [hr-reporting-service]=8084 [api-gateway]=8080)

case "$RELEASE_KEY" in (*[!A-Za-z0-9._-]*|'') echo "Invalid release key"; exit 1;; esac
TS="$(date +%Y%m%d%H%M%S)"
WORK="$(mktemp -d /tmp/lexiskids-release.XXXXXX)"
chmod 755 "$WORK"
trap 'rm -rf "$WORK"' EXIT
psql_app() { runuser -u postgres -- psql -d "$DB_NAME" -v ON_ERROR_STOP=1 -qAt "$@"; }

echo "== Release $RELEASE_KEY (commit $COMMIT_ID)"
for s in $SERVICES frontend; do
    test -f "/etc/systemd/system/lexiskids-$s.service" || { echo "Missing systemd unit lexiskids-$s"; exit 1; }
done
curl -fsS --retry 3 -o "$WORK/release.tar.gz" "$RELEASE_URL"
echo "$RELEASE_SHA  $WORK/release.tar.gz" | sha256sum -c -
mkdir -p "$WORK/release"
tar -xzf "$WORK/release.tar.gz" -C "$WORK/release"
for s in $SERVICES; do test -s "$WORK/release/backend/$s.jar"; done
test -s "$WORK/release/frontend/.output/server/index.mjs"

install -d -o ubuntu -g ubuntu -m 0750 "$BACKUP_DIR"

echo "== Database backup"
DB_BACKUP="$BACKUP_DIR/db-$TS.dump"
runuser -u postgres -- pg_dump --format=custom "$DB_NAME" > "$DB_BACKUP"
chmod 600 "$DB_BACKUP"
pg_restore --list "$DB_BACKUP" >/dev/null

echo "== Schemas and migrations"
# Everything runs as the app's DB role so new objects stay usable by the services.
APP_ROLE="$(psql_app -c "SELECT tableowner FROM pg_tables WHERE tablename = 'crm_students' LIMIT 1")"
test -n "$APP_ROLE"
if [ -f "$WORK/release/backend/init-schemas.sql" ]; then
    psql_app < "$WORK/release/backend/init-schemas.sql"
    for sch in auth_service academic_service finance_service hr_service; do
        psql_app -c "ALTER SCHEMA $sch OWNER TO \"$APP_ROLE\""
    done
fi
FIRST_RUN=0
[ "$(psql_app -c "SELECT to_regclass('public.schema_migrations') IS NULL")" = "t" ] && FIRST_RUN=1
psql_app <<'SQL'
CREATE TABLE IF NOT EXISTS public.schema_migrations (
    version VARCHAR(255) PRIMARY KEY,
    checksum CHAR(64),
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
SQL
for migration in "$WORK"/release/migrations/*.sql; do
    [ -f "$migration" ] || continue
    VERSION="$(basename "$migration")"
    [[ "$VERSION" =~ ^[A-Za-z0-9_.-]+[.]sql$ ]] || { echo "Invalid migration name: $VERSION"; exit 1; }
    CHECKSUM="$(sha256sum "$migration" | awk '{print $1}')"
    if [ "$FIRST_RUN" = 1 ]; then
        # Production already has these changes (applied before CI existed): record, don't re-run.
        psql_app -c "INSERT INTO public.schema_migrations(version, checksum) VALUES ('$VERSION', '$CHECKSUM') ON CONFLICT DO NOTHING"
        echo "Baseline: $VERSION"
        continue
    fi
    STORED="$(psql_app -c "SELECT checksum FROM public.schema_migrations WHERE version = '$VERSION'")"
    if [ -n "$STORED" ]; then
        [ "$STORED" = "$CHECKSUM" ] || echo "WARNING: $VERSION changed after it was applied; not re-running it."
        continue
    fi
    echo "Applying $VERSION"
    {
        printf 'BEGIN;\nSET LOCAL ROLE "%s";\n' "$APP_ROLE"
        cat "$migration"
        printf "\nRESET ROLE;\nINSERT INTO public.schema_migrations(version, checksum) VALUES ('%s', '%s');\nCOMMIT;\n" "$VERSION" "$CHECKSUM"
    } | psql_app
done

echo "== Back up current app"
tar -C "$APP_ROOT" -czf "$BACKUP_DIR/services-$TS.tgz" services
tar -C "$FRONTEND_DIR" -czf "$BACKUP_DIR/fe-output-$TS.tgz" .output

ALL_UNITS="$(for s in $SERVICES; do printf 'lexiskids-%s ' "$s"; done)lexiskids-frontend"
rollback() {
    echo "!! Deploy failed - restoring the previous app (DB backup kept at $DB_BACKUP)"
    for s in $SERVICES; do
        journalctl -u "lexiskids-$s" -n 80 --no-pager | grep -iE "caused by|APPLICATION FAILED" | head -3 | cut -c1-300 || true
    done
    rm -rf "$SVC_DIR"; tar -C "$APP_ROOT" -xzf "$BACKUP_DIR/services-$TS.tgz"
    rm -rf "$FRONTEND_DIR/.output"; tar -C "$FRONTEND_DIR" -xzf "$BACKUP_DIR/fe-output-$TS.tgz"
    chown -R ubuntu:ubuntu "$SVC_DIR" "$FRONTEND_DIR/.output"
    systemctl restart $ALL_UNITS || true
}

echo "== Install new app"
for s in $SERVICES; do install -o ubuntu -g ubuntu -m 644 "$WORK/release/backend/$s.jar" "$SVC_DIR/$s.jar"; done
rm -rf "$FRONTEND_DIR/.output"
cp -a "$WORK/release/frontend/.output" "$FRONTEND_DIR/.output"
chown -R ubuntu:ubuntu "$FRONTEND_DIR/.output"
# Domain services first, gateway last (restarting all at once briefly spikes CPU/RAM).
for s in auth-service academic-service finance-service hr-reporting-service; do systemctl restart "lexiskids-$s"; done
systemctl restart lexiskids-api-gateway lexiskids-frontend

echo "== Health checks"
ok=0
for _ in $(seq 1 60); do
    up=0
    for s in $SERVICES; do curl -fsS -m 3 "http://127.0.0.1:${PORT[$s]}/actuator/health" >/dev/null 2>&1 && up=$((up + 1)); done
    curl -fsS -m 3 -o /dev/null http://127.0.0.1:3000/auth 2>/dev/null && up=$((up + 1))
    [ "$up" = 6 ] && { ok=1; break; }
    sleep 5
done
LOGIN_PROBE="$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' \
    -d '{"username":"deploy-check@example.invalid","password":"not-a-real-password"}' http://127.0.0.1:8080/api/auth/login || true)"
echo "services healthy: $up/6, login probe: $LOGIN_PROBE (expect 401)"
if [ "$ok" != 1 ] || [ "$LOGIN_PROBE" != 401 ]; then
    rollback
    exit 1
fi

echo "$COMMIT_ID" > "$APP_ROOT/DEPLOYED_COMMIT"
chown ubuntu:ubuntu "$APP_ROOT/DEPLOYED_COMMIT"

for pattern in 'db-*.dump' 'services-*.tgz' 'fe-output-*.tgz' 'app-*.jar' 'auth-service-*.jar'; do
    find "$BACKUP_DIR" -maxdepth 1 -type f -name "$pattern" -printf '%T@ %p\n' |
        sort -rn | tail -n +$((KEEP_BACKUPS + 1)) | cut -d' ' -f2- | xargs -r rm -f --
done

echo "== Deployed $RELEASE_KEY (commit $COMMIT_ID)"
