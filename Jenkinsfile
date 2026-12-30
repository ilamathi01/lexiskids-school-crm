
pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 90, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '20', artifactNumToKeepStr: '10'))
    }

    triggers {
        pollSCM('H/2 * * * *')
    }

    environment {
        AWS_DEFAULT_REGION = 'ap-south-1'
        APP_NAME = 'lexiskids-school-crm'
        APP_DIR = '/opt/lexiskids'
        DOMAIN = 'lexiskidscrm.duckdns.org'
        DB_NAME = 'school_crm'
        DB_USER = 'school_crm'
        PARAM_PREFIX = '/lexiskids/prod'
        BACKEND_PORT = '8080'
        FRONTEND_PORT = '3000'
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm

                script {
                    env.COMMIT_ID = sh(
                        script: 'git rev-parse --short=12 HEAD',
                        returnStdout: true
                    ).trim()

                    env.RELEASE_KEY =
                        "${env.BUILD_NUMBER}-${env.COMMIT_ID}"
                }
            }
        }

        stage('Verify Build Agent') {
            steps {
                sh '''
                    set -eu

                    for tool in git tar sha256sum curl aws jq java node npm; do
                        command -v "$tool" >/dev/null || {
                            echo "Missing required tool: $tool"
                            exit 1
                        }
                    done

                    node -e '
                      if (Number(process.versions.node.split(".")[0]) !== 24) {
                        console.error("Node.js 24 is required");
                        process.exit(1);
                      }
                    '

                    java -version 2>&1 |
                        grep -Eq 'version "21([.]|")' || {
                            echo "Java 21 is required"
                            exit 1
                        }

                    aws --version
                '''
            }
        }

        stage('Frontend Tests') {
            steps {
                dir('frontend') {
                    sh '''
                        set -eu
                        npm ci
                        npm run lint
                        npm run test
                    '''
                }
            }
        }

        stage('Frontend Build') {
            steps {
                dir('frontend') {
                    sh '''
                        set -eu

                        npm run build

                        test -s .output/server/index.mjs

                        tar -czf ../frontend-build.tar.gz .output
                    '''
                }
            }
        }

        stage('Backend Build and Tests') {
            steps {
                dir('backend') {
                    sh '''
                        set -eu

                        chmod +x mvnw

                        ./mvnw --batch-mode clean verify
                    '''
                }
            }
        }

        stage('Package Release') {
            steps {
                sh '''
                    set -eu

                    rm -rf release

                    mkdir -p \
                        release/backend \
                        release/frontend \
                        release/migrations

                    for service in api-gateway auth-service academic-service finance-service hr-reporting-service; do
                        JAR_FILE="$(
                            find "backend/$service/target" \
                                -maxdepth 1 \
                                -type f \
                                -name '*.jar' \
                                ! -name '*-plain.jar' \
                                ! -name '*-sources.jar' \
                                ! -name '*-javadoc.jar' |
                                head -n 1
                        )"

                        test -n "$JAR_FILE"
                        cp "$JAR_FILE" "release/backend/${service}.jar"
                        test -s "release/backend/${service}.jar"
                    done

                    cp backend/infra/postgres/init-schemas.sql release/backend/init-schemas.sql

                    tar -xzf frontend-build.tar.gz \
                        -C release/frontend

                    find backend/db/manual \
                        -maxdepth 1 \
                        -type f \
                        -name '*.sql' \
                        -exec cp {} release/migrations/ \\;

                    test -n "$(
                        find release/migrations \
                            -name '*.sql' \
                            -print -quit
                    )"

                    printf '%s\n' "$COMMIT_ID" > release/COMMIT

                    tar -czf lexiskids-release.tar.gz \
                        -C release .

                    sha256sum lexiskids-release.tar.gz \
                        > lexiskids-release.sha256
                '''

                archiveArtifacts(
                    artifacts: 'lexiskids-release.tar.gz,lexiskids-release.sha256',
                    fingerprint: true
                )
            }
        }

        stage('Deploy to AWS EC2') {
            when {
                expression {
                    def branchName = (env.BRANCH_NAME ?: env.GIT_BRANCH ?: env.GIT_LOCAL_BRANCH ?: '').trim()
                    branchName = branchName.replaceFirst(/^origin\//, '')
                    branchName == 'master'
                }
            }

            steps {
                withCredentials([
                    string(credentialsId: 'AWS_ACCESS_KEY_ID', variable: 'AWS_ACCESS_KEY_ID'),
                    string(credentialsId: 'AWS_SECRET_ACCESS_KEY', variable: 'AWS_SECRET_ACCESS_KEY'),
                    string(credentialsId: 'EC2_INSTANCE_ID', variable: 'EC2_INSTANCE_ID'),
                    string(credentialsId: 'DEPLOY_BUCKET', variable: 'DEPLOY_BUCKET'),
                    string(credentialsId: 'APP_S3_BUCKET', variable: 'APP_S3_BUCKET'),
                    string(credentialsId: 'DB_PASSWORD', variable: 'DB_PASSWORD'),
                    string(credentialsId: 'JWT_SECRET', variable: 'JWT_SECRET'),
                    string(credentialsId: 'MAIL_USERNAME', variable: 'MAIL_USERNAME'),
                    string(credentialsId: 'MAIL_PASSWORD', variable: 'MAIL_PASSWORD'),
                    string(credentialsId: 'MAIL_FROM', variable: 'MAIL_FROM'),
                    string(credentialsId: 'LETSENCRYPT_EMAIL', variable: 'LETSENCRYPT_EMAIL')
                ]) {

                    sh '''
                        set -eu
                        set +x

                        export AWS_ACCESS_KEY_ID
                        export AWS_SECRET_ACCESS_KEY
                        export AWS_DEFAULT_REGION

                        aws sts get-caller-identity >/dev/null

                        put_secret() {
                            aws ssm put-parameter \
                                --name "$PARAM_PREFIX/$1" \
                                --type SecureString \
                                --value "$2" \
                                --overwrite >/dev/null
                        }

                        put_secret DB_PASSWORD "$DB_PASSWORD"
                        put_secret JWT_SECRET "$JWT_SECRET"
                        put_secret MAIL_USERNAME "$MAIL_USERNAME"
                        put_secret MAIL_PASSWORD "$MAIL_PASSWORD"
                        put_secret MAIL_FROM "$MAIL_FROM"
                        put_secret APP_S3_BUCKET "$APP_S3_BUCKET"
                        put_secret DEPLOY_BUCKET "$DEPLOY_BUCKET"
                        put_secret LETSENCRYPT_EMAIL "$LETSENCRYPT_EMAIL"

                        RELEASE_PREFIX="releases/$RELEASE_KEY"

                        aws s3 cp \
                            lexiskids-release.tar.gz \
                            "s3://$DEPLOY_BUCKET/$RELEASE_PREFIX/lexiskids-release.tar.gz"

                        aws s3 cp \
                            lexiskids-release.sha256 \
                            "s3://$DEPLOY_BUCKET/$RELEASE_PREFIX/lexiskids-release.sha256"

                        # Generate deployment script.
                        cat > deploy-ec2.sh <<'REMOTE'
#!/usr/bin/env bash

set -Eeuo pipefail

REGION="ap-south-1"
APP_DIR="/opt/lexiskids"
DOMAIN="lexiskidscrm.duckdns.org"

DB_NAME="school_crm"
DB_USER="school_crm"

PARAM_PREFIX="/lexiskids/prod"

BACKEND_PORT="8080"
FRONTEND_PORT="3000"

RELEASE_KEY="${1:?Release key required}"
COMMIT_ID="${2:?Commit ID required}"

export DEBIAN_FRONTEND=noninteractive

echo "Installing server dependencies..."

apt-get update

apt-get install -y \
    ca-certificates \
    curl \
    unzip \
    tar \
    jq \
    nginx \
    postgresql \
    postgresql-contrib \
    openjdk-21-jre-headless \
    certbot \
    python3-certbot-nginx

# AWS CLI is required before Parameter Store access.
if ! command -v aws >/dev/null 2>&1; then
    echo "AWS CLI is missing. Installing..."

    ARCH="$(dpkg --print-architecture)"

    case "$ARCH" in
        amd64)
            AWS_ARCH="x86_64"
            ;;
        arm64)
            AWS_ARCH="aarch64"
            ;;
        *)
            echo "Unsupported architecture: $ARCH"
            exit 1
            ;;
    esac

    curl -fsSL \
        "https://awscli.amazonaws.com/awscli-exe-linux-${AWS_ARCH}.zip" \
        -o /tmp/awscliv2.zip

    unzip -q /tmp/awscliv2.zip -d /tmp

    /tmp/aws/install

    rm -rf /tmp/aws /tmp/awscliv2.zip
fi

# Node.js 24.
if ! command -v node >/dev/null 2>&1 || \
   ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) === 24 ? 0 : 1)'; then

    curl -fsSL \
        https://deb.nodesource.com/setup_24.x \
        -o /tmp/nodesource_setup.sh

    bash /tmp/nodesource_setup.sh

    apt-get install -y nodejs

    rm -f /tmp/nodesource_setup.sh
fi

java -version
node --version
aws --version

# SSM Agent must already be online.
if ! systemctl is-active --quiet amazon-ssm-agent; then
    echo "ERROR: SSM Agent is not active."
    exit 1
fi

# Verify instance role.
aws sts get-caller-identity >/dev/null

get_secret() {
    aws ssm get-parameter \
        --region "$REGION" \
        --name "$PARAM_PREFIX/$1" \
        --with-decryption \
        --query 'Parameter.Value' \
        --output text
}

DB_PASSWORD="$(get_secret DB_PASSWORD)"
JWT_SECRET="$(get_secret JWT_SECRET)"
MAIL_USERNAME="$(get_secret MAIL_USERNAME)"
MAIL_PASSWORD="$(get_secret MAIL_PASSWORD)"
MAIL_FROM="$(get_secret MAIL_FROM)"
APP_S3_BUCKET="$(get_secret APP_S3_BUCKET)"
DEPLOY_BUCKET="$(get_secret DEPLOY_BUCKET)"
LETSENCRYPT_EMAIL="$(get_secret LETSENCRYPT_EMAIL)"

systemctl enable --now postgresql
systemctl enable --now nginx

# Create application user.
if ! id lexiskids >/dev/null 2>&1; then
    useradd \
        --system \
        --home-dir "$APP_DIR" \
        --shell /usr/sbin/nologin \
        lexiskids
fi

install -d \
    -o lexiskids \
    -g lexiskids \
    -m 0750 \
    "$APP_DIR" \
    "$APP_DIR/releases" \
    "$APP_DIR/shared"

# PostgreSQL role.
runuser -u postgres -- psql \
    -v ON_ERROR_STOP=1 \
    --set=db_password="$DB_PASSWORD" <<'SQL'

SELECT format(
    'CREATE ROLE school_crm LOGIN PASSWORD %L',
    :'db_password'
)
WHERE NOT EXISTS (
    SELECT 1
    FROM pg_roles
    WHERE rolname = 'school_crm'
)
\gexec

ALTER ROLE school_crm
WITH LOGIN PASSWORD :'db_password';

SQL

DB_EXISTS="$(
    runuser -u postgres -- psql \
        -tAc "SELECT 1 FROM pg_database WHERE datname = 'school_crm'"
)"

if [ "$DB_EXISTS" != "1" ]; then
    echo "ERROR: Database $DB_NAME does not exist."
    echo "Restore a verified PostgreSQL baseline backup before deployment."
    exit 1
fi

# Validate baseline schema.
BASELINE_TABLES="$(
    runuser -u postgres -- psql \
        -d "$DB_NAME" \
        -tAc "
            SELECT COUNT(*)
            FROM information_schema.tables
            WHERE table_schema = 'public'
              AND table_name IN (
                  'crm_students',
                  'crm_staff',
                  'crm_fee',
                  'crm_calendar_event',
                  'crm_expenses'
              )
        "
)"

if [ "${BASELINE_TABLES//[[:space:]]/}" != "5" ]; then
    echo "ERROR: Baseline schema is missing."
    echo "Restore a verified database baseline before deployment."
    exit 1
fi

# Migration history.
runuser -u postgres -- psql \
    -d "$DB_NAME" \
    -v ON_ERROR_STOP=1 <<'SQL'

CREATE TABLE IF NOT EXISTS public.schema_migrations (
    version VARCHAR(255) PRIMARY KEY,
    checksum CHAR(64),
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.schema_migrations
    ADD COLUMN IF NOT EXISTS checksum CHAR(64);

SQL

# Write systemd EnvironmentFile values with correct escaping.
# Export only the values needed by the writer; never print them to logs.
# The frontend is served from DOMAIN, so allow that exact HTTPS origin.
APP_CORS_ALLOWED_ORIGINS="https://$DOMAIN"
export DB_PASSWORD JWT_SECRET MAIL_USERNAME MAIL_PASSWORD MAIL_FROM
export APP_S3_BUCKET DB_NAME DB_USER REGION BACKEND_PORT APP_CORS_ALLOWED_ORIGINS

python3 - <<'PYENV'
import os
from pathlib import Path

keys = [
    "DB_USERNAME", "DB_PASSWORD", "DB_POOL_MAX_SIZE", "DB_POOL_MIN_IDLE", "DDL_AUTO",
    "JWT_SECRET", "JWT_EXPIRATION_MS", "AWS_REGION", "AWS_S3_BUCKET",
    "APP_CORS_ALLOWED_ORIGINS",
    "MAIL_HOST", "MAIL_PORT", "MAIL_USERNAME", "MAIL_PASSWORD",
    "MAIL_FROM",
    "AUTH_SERVICE_URL", "ACADEMIC_SERVICE_URL", "FINANCE_SERVICE_URL", "HR_REPORTING_SERVICE_URL",
]

values = {
    "DB_USERNAME": os.environ["DB_USER"],
    "DB_PASSWORD": os.environ["DB_PASSWORD"],
    "DB_POOL_MAX_SIZE": "5",
    "DB_POOL_MIN_IDLE": "1",
    "DDL_AUTO": "update",
    "JWT_SECRET": os.environ["JWT_SECRET"],
    "JWT_EXPIRATION_MS": "3600000",
    "AWS_REGION": os.environ["REGION"],
    "AWS_S3_BUCKET": os.environ["APP_S3_BUCKET"],
    "APP_CORS_ALLOWED_ORIGINS": os.environ["APP_CORS_ALLOWED_ORIGINS"],
    "MAIL_HOST": "smtp.gmail.com",
    "MAIL_PORT": "587",
    "MAIL_USERNAME": os.environ["MAIL_USERNAME"],
    "MAIL_PASSWORD": os.environ["MAIL_PASSWORD"],
    "MAIL_FROM": os.environ["MAIL_FROM"],
    "AUTH_SERVICE_URL": "http://127.0.0.1:8081",
    "ACADEMIC_SERVICE_URL": "http://127.0.0.1:8082",
    "FINANCE_SERVICE_URL": "http://127.0.0.1:8083",
    "HR_REPORTING_SERVICE_URL": "http://127.0.0.1:8084",
}

lines = []
for key in keys:
    value = values[key]
    if "\n" in value or "\r" in value or "\x00" in value:
        raise SystemExit(f"ERROR: {key} contains an unsupported control character")
    escaped = value.replace("\\", "\\\\").replace('"', '\\"')
    lines.append(f'{key}="{escaped}"')

path = Path("/etc/lexiskids.env")
path.write_text("\n".join(lines) + "\n", encoding="utf-8")
os.chmod(path, 0o600)
PYENV

chmod 600 /etc/lexiskids.env
chown root:root /etc/lexiskids.env

# Download and verify release.
RELEASE_DIR="$APP_DIR/releases/$RELEASE_KEY"

mkdir -p "$RELEASE_DIR"

aws s3 cp \
    "s3://$DEPLOY_BUCKET/releases/$RELEASE_KEY/lexiskids-release.tar.gz" \
    /tmp/lexiskids-release.tar.gz

aws s3 cp \
    "s3://$DEPLOY_BUCKET/releases/$RELEASE_KEY/lexiskids-release.sha256" \
    /tmp/lexiskids-release.sha256

cd /tmp

sha256sum -c lexiskids-release.sha256

tar -xzf lexiskids-release.tar.gz \
    -C "$RELEASE_DIR"

for service in api-gateway auth-service academic-service finance-service hr-reporting-service; do
    test -s "$RELEASE_DIR/backend/${service}.jar"
done
test -s "$RELEASE_DIR/backend/init-schemas.sql"
test -s "$RELEASE_DIR/frontend/.output/server/index.mjs"
test -s "$RELEASE_DIR/COMMIT"

chown -R lexiskids:lexiskids "$RELEASE_DIR"

# Ensure microservice schemas exist idempotently on PostgreSQL.
runuser -u postgres -- psql \
    -d "$DB_NAME" \
    -v ON_ERROR_STOP=1 \
    -f "$RELEASE_DIR/backend/init-schemas.sql"

# Back up the database before applying any migration.
# Keep database backups outside APP_DIR. The APP_DIR parent is owned by
# lexiskids and is not traversable by the postgres service account.
BACKUP_DIR="/var/backups/lexiskids"
# Do not change ownership or permissions on the system /var/backups directory.
# Only the application-specific child directory belongs to postgres.
install -d -o root -g root -m 0755 /var/backups
install -d -o postgres -g postgres -m 0700 "$BACKUP_DIR"
BACKUP_FILE="$BACKUP_DIR/${DB_NAME}-${RELEASE_KEY}.dump"

runuser -u postgres -- pg_dump \
    --format=custom \
    --no-owner \
    --no-acl \
    --file="$BACKUP_FILE" \
    "$DB_NAME"

chown postgres:postgres "$BACKUP_FILE"
chmod 0600 "$BACKUP_FILE"
test -s "$BACKUP_FILE"

# Validate that the custom-format archive is readable before migrations.
runuser -u postgres -- pg_restore --list "$BACKUP_FILE" >/dev/null

# Retain the latest seven database backups. NUL delimiters avoid path parsing issues.
mapfile -d '' OLD_BACKUPS < <(
    find "$BACKUP_DIR" \
        -mindepth 1 \
        -maxdepth 1 \
        -type f \
        -name 'school_crm-*.dump' \
        -printf '%T@ %p\0' |
        sort -z -rn |
        cut -z -d' ' -f2- |
        tail -z -n +8
)

for old_backup in "${OLD_BACKUPS[@]}"; do
    [ "$old_backup" = "$BACKUP_FILE" ] || rm -f -- "$old_backup"
done

# Apply unapplied SQL migrations.
for migration in "$RELEASE_DIR"/migrations/*.sql; do

    [ -f "$migration" ] || continue

    VERSION="$(basename "$migration")"

    if [[ ! "$VERSION" =~ ^[A-Za-z0-9_.-]+[.]sql$ ]]; then
        echo "Invalid migration filename: $VERSION"
        exit 1
    fi

    CHECKSUM="$(sha256sum "$migration" | awk '{print $1}')"

    STORED_CHECKSUM="$(
        runuser -u postgres -- psql \
            -d "$DB_NAME" \
            -v ON_ERROR_STOP=1 \
            -tAc "SELECT COALESCE(checksum, '') FROM public.schema_migrations WHERE version = '$VERSION'"
    )"

    APPLIED="$(
        runuser -u postgres -- psql \
            -d "$DB_NAME" \
            -v ON_ERROR_STOP=1 \
            -tAc "SELECT 1 FROM public.schema_migrations WHERE version = '$VERSION'"
    )"

    if [ "$APPLIED" = "1" ]; then
        if [ -n "$(printf '%s' "$STORED_CHECKSUM" | tr -d '[:space:]')" ] && \
           [ "$(printf '%s' "$STORED_CHECKSUM" | tr -d '[:space:]')" != "$CHECKSUM" ]; then
            echo "ERROR: Applied migration was modified: $VERSION"
            exit 1
        fi

        if [ -z "$(printf '%s' "$STORED_CHECKSUM" | tr -d '[:space:]')" ]; then
            runuser -u postgres -- psql \
                -d "$DB_NAME" \
                -v ON_ERROR_STOP=1 \
                -c "UPDATE public.schema_migrations SET checksum = '$CHECKSUM' WHERE version = '$VERSION'"
        fi

        echo "Already applied: $VERSION"
        continue
    fi

    echo "Applying migration: $VERSION"

    COMBINED_SQL="$(mktemp)"
    cat "$migration" > "$COMBINED_SQL"

    printf "\nINSERT INTO public.schema_migrations(version, checksum) VALUES ('%s', '%s');\n" \
        "$VERSION" "$CHECKSUM" >> "$COMBINED_SQL"

    runuser -u postgres -- psql \
        -d "$DB_NAME" \
        -v ON_ERROR_STOP=1 \
        --single-transaction \
        -f "$COMBINED_SQL"

    rm -f "$COMBINED_SQL"

done

PREVIOUS_RELEASE=""

if [ -L "$APP_DIR/current" ]; then
    PREVIOUS_RELEASE="$(readlink -f "$APP_DIR/current" || true)"
fi

# Disable legacy monolithic backend unit if present.
systemctl disable --now lexiskids-backend 2>/dev/null || true

create_service() {
    local name="$1"
    local port="$2"
    local schema="$3"
    local xmx="$4"

    local db_env=""
    if [ -n "$schema" ]; then
        db_env="Environment=DB_URL=jdbc:postgresql://127.0.0.1:5432/${DB_NAME}?currentSchema=${schema}"
    fi

    cat > "/etc/systemd/system/lexiskids-${name}.service" <<EOF
[Unit]
Description=LexisKids CRM ${name}
After=network.target postgresql.service
Requires=postgresql.service

[Service]
Type=simple
User=lexiskids
Group=lexiskids
EnvironmentFile=/etc/lexiskids.env
Environment=PORT=${port}
${db_env}
WorkingDirectory=$APP_DIR/current/backend
ExecStart=/usr/bin/java -Xms48m -Xmx${xmx} -XX:+UseSerialGC -Xss256k -XX:+ExitOnOutOfMemoryError -jar $APP_DIR/current/backend/${name}.jar
Restart=always
RestartSec=10
SuccessExitStatus=143
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF
}

create_service "auth-service" "8081" "auth_service" "224m"
create_service "academic-service" "8082" "academic_service" "224m"
create_service "finance-service" "8083" "finance_service" "224m"
create_service "hr-reporting-service" "8084" "hr_service" "224m"
create_service "api-gateway" "$BACKEND_PORT" "" "160m"

# Frontend systemd service.
cat > /etc/systemd/system/lexiskids-frontend.service <<EOF
[Unit]
Description=LexisKids CRM Frontend
After=network.target

[Service]
Type=simple
User=lexiskids
Group=lexiskids
Environment=NODE_ENV=production
Environment=PORT=$FRONTEND_PORT
WorkingDirectory=$APP_DIR/current/frontend/.output
ExecStart=/usr/bin/node $APP_DIR/current/frontend/.output/server/index.mjs
Restart=always
RestartSec=10
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF

# Nginx.
cat > /etc/nginx/sites-available/lexiskids <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;

    client_max_body_size 12m;

    location /api/ {
        proxy_pass http://127.0.0.1:$BACKEND_PORT;
        proxy_http_version 1.1;
        proxy_buffering off;
        proxy_read_timeout 3600s;

        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location /actuator/ {
        return 404;
    }

    location / {
        proxy_pass http://127.0.0.1:$FRONTEND_PORT;
        proxy_http_version 1.1;

        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF

ln -sfn \
    /etc/nginx/sites-available/lexiskids \
    /etc/nginx/sites-enabled/lexiskids

rm -f /etc/nginx/sites-enabled/default

nginx -t
systemctl reload nginx
systemctl daemon-reload

systemctl enable lexiskids-auth-service lexiskids-academic-service lexiskids-finance-service lexiskids-hr-reporting-service lexiskids-api-gateway lexiskids-frontend

# Switch application release atomically.
ln -sfn "$RELEASE_DIR" "$APP_DIR/current.next"
mv -Tf "$APP_DIR/current.next" "$APP_DIR/current"

rollback() {
    echo "Deployment failed. Restoring previous release."

    if [ -n "$PREVIOUS_RELEASE" ] && \
       [ -d "$PREVIOUS_RELEASE" ]; then

        ln -sfn "$PREVIOUS_RELEASE" "$APP_DIR/current.rollback"
        mv -Tf "$APP_DIR/current.rollback" "$APP_DIR/current"

        systemctl restart lexiskids-auth-service lexiskids-academic-service lexiskids-finance-service lexiskids-hr-reporting-service lexiskids-api-gateway || true
        systemctl restart lexiskids-frontend || true

        echo "Previous application release restored."
    else
        echo "No previous release available."
    fi
}

if ! systemctl restart lexiskids-auth-service lexiskids-academic-service lexiskids-finance-service lexiskids-hr-reporting-service lexiskids-api-gateway; then
    rollback
    exit 1
fi

if ! systemctl restart lexiskids-frontend; then
    rollback
    exit 1
fi

# Health checks.
BACKEND_OK=0
FRONTEND_OK=0

for attempt in $(seq 1 36); do

    if curl -fsS "http://127.0.0.1:$BACKEND_PORT/actuator/health" >/dev/null && \
       curl -fsS "http://127.0.0.1:8081/actuator/health" >/dev/null && \
       curl -fsS "http://127.0.0.1:8082/actuator/health" >/dev/null && \
       curl -fsS "http://127.0.0.1:8083/actuator/health" >/dev/null && \
       curl -fsS "http://127.0.0.1:8084/actuator/health" >/dev/null; then
        BACKEND_OK=1
    fi

    if curl -fsS \
        "http://127.0.0.1:$FRONTEND_PORT/" \
        >/dev/null; then
        FRONTEND_OK=1
    fi

    if [ "$BACKEND_OK" -eq 1 ] && \
       [ "$FRONTEND_OK" -eq 1 ]; then
        break
    fi

    sleep 5
done

if [ "$BACKEND_OK" -ne 1 ] || [ "$FRONTEND_OK" -ne 1 ]; then

    for unit in lexiskids-api-gateway lexiskids-auth-service lexiskids-academic-service lexiskids-finance-service lexiskids-hr-reporting-service lexiskids-frontend; do
        journalctl -u "$unit" -n 40 --no-pager || true
    done

    rollback
    exit 1
fi

# HTTPS.
# Reconcile the Nginx TLS configuration on every deployment.
# The HTTP server block above is rewritten on each release; running Certbot
# every time ensures an existing certificate's HTTPS redirect/server block
# is restored instead of silently leaving the site HTTP-only.
certbot --nginx \
    --non-interactive \
    --agree-tos \
    --redirect \
    --keep-until-expiring \
    --email "$LETSENCRYPT_EMAIL" \
    -d "$DOMAIN"

nginx -t
systemctl reload nginx
systemctl enable --now certbot.timer

# Keep the newest five release directories; preserve the active release.
mapfile -d '' OLD_RELEASES < <(
    find "$APP_DIR/releases" \
        -mindepth 1 \
        -maxdepth 1 \
        -type d \
        -printf '%T@ %p\0' |
        sort -z -rn |
        cut -z -d' ' -f2- |
        tail -z -n +6
)

for old_release in "${OLD_RELEASES[@]}"; do
    if [ "$old_release" != "$RELEASE_DIR" ] && \
       [ "$old_release" != "$PREVIOUS_RELEASE" ]; then
        rm -rf -- "$old_release"
    fi
done

rm -f \
    /tmp/lexiskids-release.tar.gz \
    /tmp/lexiskids-release.sha256

echo "Deployment completed: $RELEASE_KEY"
echo "Commit: $COMMIT_ID"

REMOTE

                        chmod 700 deploy-ec2.sh

                        aws s3 cp \
                            deploy-ec2.sh \
                            "s3://$DEPLOY_BUCKET/$RELEASE_PREFIX/deploy-ec2.sh"

                        # Fixed bootstrap:
                        # no nested heredoc and no local shell variable expansion.
                        BOOTSTRAP_COMMAND="$(
                            printf '%s\n' \
                                'set -eu' \
                                'export DEBIAN_FRONTEND=noninteractive' \
                                'apt-get update' \
                                'apt-get install -y awscli' \
                                "aws s3 cp 's3://$DEPLOY_BUCKET/$RELEASE_PREFIX/deploy-ec2.sh' /tmp/deploy-ec2.sh --region '$AWS_DEFAULT_REGION'" \
                                'chmod 700 /tmp/deploy-ec2.sh' \
                                "bash /tmp/deploy-ec2.sh '$RELEASE_KEY' '$COMMIT_ID'"
                        )"

                        PARAMETERS="$(
                            jq -n \
                                --arg command "$BOOTSTRAP_COMMAND" \
                                '{commands: [$command]}'
                        )"

                        COMMAND_ID="$(
                            aws ssm send-command \
                                --instance-ids "$EC2_INSTANCE_ID" \
                                --document-name AWS-RunShellScript \
                                --comment "LexisKids deployment $RELEASE_KEY" \
                                --timeout-seconds 3600 \
                                --parameters "$PARAMETERS" \
                                --query 'Command.CommandId' \
                                --output text
                        )"

                        echo "SSM command ID: $COMMAND_ID"

                        STATUS="Pending"

                        for attempt in $(seq 1 360); do

                            STATUS="$(
                                aws ssm get-command-invocation \
                                    --command-id "$COMMAND_ID" \
                                    --instance-id "$EC2_INSTANCE_ID" \
                                    --query 'Status' \
                                    --output text 2>/dev/null || echo Pending
                            )"

                            echo "Deployment status: $STATUS"

                            case "$STATUS" in
                                Success)
                                    break
                                    ;;

                                Failed|Cancelled|TimedOut|Cancelling|Undeliverable|Terminated)
                                    aws ssm get-command-invocation \
                                        --command-id "$COMMAND_ID" \
                                        --instance-id "$EC2_INSTANCE_ID" \
                                        --query 'StandardErrorContent' \
                                        --output text || true

                                    exit 1
                                    ;;
                            esac

                            sleep 10
                        done

                        if [ "$STATUS" != "Success" ]; then
                            echo "SSM deployment timed out."
                            exit 1
                        fi

                        aws ssm get-command-invocation \
                            --command-id "$COMMAND_ID" \
                            --instance-id "$EC2_INSTANCE_ID" \
                            --query 'StandardOutputContent' \
                            --output text
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'LexisKids CRM CI/CD pipeline completed successfully.'
        }

        failure {
            echo 'Pipeline failed. Review Jenkins console and SSM output.'
        }

        always {
            deleteDir()
        }
    }
}
