
pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 90, unit: 'MINUTES')
        buildDiscarder(
            logRotator(
                numToKeepStr: '20',
                artifactNumToKeepStr: '10'
            )
        )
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

                    echo "Building ${env.APP_NAME}"
                    echo "Release: ${env.RELEASE_KEY}"
                }
            }
        }

        stage('Verify Build Agent') {
            steps {
                sh '''
                    set -eu

                    for tool in git tar sha256sum curl aws jq java node npm; do
                        command -v "$tool" >/dev/null || {
                            echo "Missing build-agent tool: $tool"
                            exit 1
                        }
                    done

                    java -version
                    node --version
                    npm --version
                    aws --version

                    node -e '
                      const major = Number(process.versions.node.split(".")[0]);
                      if (major !== 24) {
                        console.error("Node.js 24 is required");
                        process.exit(1);
                      }
                    '

                    java -version 2>&1 | grep -E '21\\.' >/dev/null || {
                        echo "Java 21 is required"
                        exit 1
                    }
                '''
            }
        }

        stage('Frontend Install and Tests') {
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

                        JAR_FILE="$(
                            find target \
                              -maxdepth 1 \
                              -type f \
                              -name '*.jar' \
                              ! -name '*-plain.jar' \
                              ! -name '*-sources.jar' \
                              ! -name '*-javadoc.jar' \
                              | head -n 1
                        )"

                        test -n "$JAR_FILE"

                        cp "$JAR_FILE" target/lexiskids-app.jar

                        test -s target/lexiskids-app.jar
                    '''
                }
            }
        }

        stage('Package Release') {
            steps {
                sh '''
                    set -eu

                    rm -rf release
                    mkdir -p release/backend release/frontend

                    cp backend/target/lexiskids-app.jar \
                       release/backend/lexiskids-app.jar

                    tar -xzf frontend-build.tar.gz \
                        -C release/frontend

                    mkdir -p release/migrations

                    cp backend/src/main/resources/db/manual/*.sql \
                       release/migrations/

                    printf '%s\\n' "$COMMIT_ID" > release/COMMIT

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

        stage('Deploy to AWS') {
            when {
                branch 'master'
            }

            steps {
                withCredentials([
                    string(
                        credentialsId: 'AWS_ACCESS_KEY_ID',
                        variable: 'AWS_ACCESS_KEY_ID'
                    ),
                    string(
                        credentialsId: 'AWS_SECRET_ACCESS_KEY',
                        variable: 'AWS_SECRET_ACCESS_KEY'
                    ),
                    string(
                        credentialsId: 'EC2_INSTANCE_ID',
                        variable: 'EC2_INSTANCE_ID'
                    ),
                    string(
                        credentialsId: 'DEPLOY_BUCKET',
                        variable: 'DEPLOY_BUCKET'
                    ),
                    string(
                        credentialsId: 'APP_S3_BUCKET',
                        variable: 'APP_S3_BUCKET'
                    ),
                    string(
                        credentialsId: 'DB_PASSWORD',
                        variable: 'DB_PASSWORD'
                    ),
                    string(
                        credentialsId: 'JWT_SECRET',
                        variable: 'JWT_SECRET'
                    ),
                    string(
                        credentialsId: 'MAIL_USERNAME',
                        variable: 'MAIL_USERNAME'
                    ),
                    string(
                        credentialsId: 'MAIL_PASSWORD',
                        variable: 'MAIL_PASSWORD'
                    ),
                    string(
                        credentialsId: 'MAIL_FROM',
                        variable: 'MAIL_FROM'
                    ),
                    string(
                        credentialsId: 'LETSENCRYPT_EMAIL',
                        variable: 'LETSENCRYPT_EMAIL'
                    )
                ]) {

                    sh '''
                        set -eu
                        set +x

                        export AWS_ACCESS_KEY_ID
                        export AWS_SECRET_ACCESS_KEY
                        export AWS_DEFAULT_REGION

                        aws sts get-caller-identity >/dev/null

                        # Store application secrets in Parameter Store.
                        put_secret() {
                            aws ssm put-parameter \
                              --name "$PARAM_PREFIX/$1" \
                              --type SecureString \
                              --value "$2" \
                              --overwrite \
                              >/dev/null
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

                        # Generate the EC2 deployment script.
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

export DEBIAN_FRONTEND=noninteractive

echo "Installing EC2 dependencies..."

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

# Install AWS CLI v2 if missing.
if ! command -v aws >/dev/null 2>&1; then

    ARCH="$(dpkg --print-architecture)"

    case "$ARCH" in
        amd64)
            AWS_ARCH="x86_64"
            ;;
        arm64)
            AWS_ARCH="aarch64"
            ;;
        *)
            echo "Unsupported EC2 architecture: $ARCH"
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

# Install Node.js 24.
if ! command -v node >/dev/null 2>&1 || \
   ! node -e '
      process.exit(
        Number(process.versions.node.split(".")[0]) === 24 ? 0 : 1
      )
   '; then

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

# SSM must already be registered and online.
if ! systemctl is-active --quiet amazon-ssm-agent; then
    echo "SSM Agent is not active."
    exit 1
fi

# Check EC2 instance role.
aws sts get-caller-identity >/dev/null

systemctl enable --now postgresql
systemctl enable --now nginx

# Create application service account.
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

# Configure PostgreSQL role.
sudo -u postgres psql \
  -v ON_ERROR_STOP=1 \
  --set=db_password="$DB_PASSWORD" <<'SQL'

SELECT format(
    'CREATE ROLE school_crm LOGIN PASSWORD %L',
    :'db_password'
)
WHERE NOT EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname = 'school_crm'
)
\gexec

ALTER ROLE school_crm
WITH LOGIN PASSWORD :'db_password';

SQL

# Create database only if it does not exist.
DB_EXISTS="$(
    sudo -u postgres psql \
      -tAc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'"
)"

if [ "$DB_EXISTS" != "1" ]; then
    sudo -u postgres createdb \
      --owner="$DB_USER" \
      "$DB_NAME"
fi

# Do not silently accept an empty or incomplete baseline schema.
BASELINE_TABLES="$(
    sudo -u postgres psql \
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
    echo "ERROR: Database baseline schema is missing."
    echo "Restore the verified baseline schema before deploying."
    exit 1
fi

# Create migration tracking table.
sudo -u postgres psql \
  -d "$DB_NAME" \
  -v ON_ERROR_STOP=1 <<'SQL'

CREATE TABLE IF NOT EXISTS public.schema_migrations (
    version VARCHAR(255) PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

SQL

# Configure application secrets.
umask 077

cat > /etc/lexiskids.env <<EOF
DB_URL=jdbc:postgresql://127.0.0.1:5432/$DB_NAME
DB_USERNAME=$DB_USER
DB_PASSWORD=$DB_PASSWORD
DDL_AUTO=validate

JWT_SECRET=$JWT_SECRET
JWT_EXPIRATION_MS=3600000

AWS_REGION=$REGION
AWS_S3_BUCKET=$APP_S3_BUCKET

MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=$MAIL_USERNAME
MAIL_PASSWORD=$MAIL_PASSWORD
MAIL_FROM=$MAIL_FROM

PORT=$BACKEND_PORT
EOF

chmod 600 /etc/lexiskids.env
chown root:root /etc/lexiskids.env

# Download release.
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

test -s "$RELEASE_DIR/backend/lexiskids-app.jar"
test -s "$RELEASE_DIR/frontend/.output/server/index.mjs"

chown -R lexiskids:lexiskids "$RELEASE_DIR"

# Apply only unapplied SQL migrations.
# Each SQL file runs in its own transaction.
for migration in "$RELEASE_DIR"/migrations/*.sql; do

    [ -f "$migration" ] || continue

    VERSION="$(basename "$migration")"

    APPLIED="$(
        sudo -u postgres psql \
          -d "$DB_NAME" \
          -tAc "
            SELECT 1
            FROM public.schema_migrations
            WHERE version = '$VERSION'
          "
    )"

    if [ "$APPLIED" = "1" ]; then
        echo "Migration already applied: $VERSION"
        continue
    fi

    echo "Applying migration: $VERSION"

    sudo -u postgres psql \
      -d "$DB_NAME" \
      -v ON_ERROR_STOP=1 \
      --single-transaction \
      -f "$migration"

    sudo -u postgres psql \
      -d "$DB_NAME" \
      -v ON_ERROR_STOP=1 \
      -c "
        INSERT INTO public.schema_migrations(version)
        VALUES ('$VERSION')
      "
done

PREVIOUS_RELEASE=""

if [ -L "$APP_DIR/current" ]; then
    PREVIOUS_RELEASE="$(readlink -f "$APP_DIR/current" || true)"
fi

# Backend service.
cat > /etc/systemd/system/lexiskids-backend.service <<EOF
[Unit]
Description=LexisKids CRM Backend
After=network.target postgresql.service
Requires=postgresql.service

[Service]
Type=simple
User=lexiskids
Group=lexiskids
EnvironmentFile=/etc/lexiskids.env
WorkingDirectory=$APP_DIR/current/backend
ExecStart=/usr/bin/java -jar $APP_DIR/current/backend/lexiskids-app.jar
Restart=always
RestartSec=10
SuccessExitStatus=143
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF

# Frontend service.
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

# Nginx configuration.
cat > /etc/nginx/sites-available/lexiskids <<EOF
server {
    listen 80;
    listen [::]:80;

    server_name $DOMAIN;

    client_max_body_size 12m;

    location /api/ {
        proxy_pass http://127.0.0.1:$BACKEND_PORT;
        proxy_http_version 1.1;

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
systemctl enable lexiskids-backend lexiskids-frontend

# Atomic release switch.
ln -sfn "$RELEASE_DIR" "$APP_DIR/current.next"
mv -Tf "$APP_DIR/current.next" "$APP_DIR/current"

rollback() {
    echo "Deployment failed. Starting rollback."

    if [ -n "$PREVIOUS_RELEASE" ] && \
       [ -d "$PREVIOUS_RELEASE" ]; then

        ln -sfn "$PREVIOUS_RELEASE" "$APP_DIR/current.rollback"
        mv -Tf "$APP_DIR/current.rollback" "$APP_DIR/current"

        systemctl restart lexiskids-backend || true
        systemctl restart lexiskids-frontend || true

        echo "Previous application release restored."
    else
        echo "No previous release available."
    fi
}

systemctl restart lexiskids-backend

systemctl restart lexiskids-frontend

BACKEND_OK=0
FRONTEND_OK=0

for attempt in $(seq 1 36); do

    if curl -fsS \
      "http://127.0.0.1:$BACKEND_PORT/actuator/health" \
      >/dev/null; then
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

if [ "$BACKEND_OK" -ne 1 ] || \
   [ "$FRONTEND_OK" -ne 1 ]; then

    journalctl \
      -u lexiskids-backend \
      -n 100 \
      --no-pager || true

    journalctl \
      -u lexiskids-frontend \
      -n 100 \
      --no-pager || true

    rollback
    exit 1
fi

# Configure HTTPS after DNS and security group are ready.
if [ ! -s "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then

    certbot --nginx \
      --non-interactive \
      --agree-tos \
      --redirect \
      --email "$LETSENCRYPT_EMAIL" \
      -d "$DOMAIN"
fi

systemctl enable --now certbot.timer

# Retain current and previous releases.
find "$APP_DIR/releases" \
  -mindepth 1 \
  -maxdepth 1 \
  -type d \
  -printf '%T@ %p\\n' |
  sort -rn |
  tail -n +6 |
  cut -d' ' -f2- |
  while read -r old_release; do
      [ "$old_release" = "$RELEASE_DIR" ] || \
        rm -rf "$old_release"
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

                        # SSM executes on the already registered EC2 instance.
                        SSM_COMMAND="aws s3 cp s3://$DEPLOY_BUCKET/$RELEASE_PREFIX/deploy-ec2.sh /tmp/deploy-ec2.sh --region $AWS_DEFAULT_REGION && chmod 700 /tmp/deploy-ec2.sh && bash /tmp/deploy-ec2.sh $RELEASE_KEY $COMMIT_ID"

                        PARAMETERS="$(
                            jq -n \
                              --arg command "$SSM_COMMAND" \
                              '{commands: [$command]}'
                        )"

                        COMMAND_ID="$(
                            aws ssm send-command \
                              --instance-ids "$EC2_INSTANCE_ID" \
                              --document-name AWS-RunShellScript \
                              --comment "LexisKids deployment $RELEASE_KEY" \
                              --parameters "$PARAMETERS" \
                              --query 'Command.CommandId' \
                              --output text
                        )"

                        echo "SSM command: $COMMAND_ID"

                        STATUS="Pending"

                        for attempt in $(seq 1 90); do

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

                                Failed|Cancelled|TimedOut|Cancelling)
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
            echo 'LexisKids CRM deployment completed successfully.'
        }

        failure {
            echo 'Pipeline failed. Check Jenkins console and AWS SSM output.'
        }

        always {
            cleanWs(
                deleteDirs: true,
                notFailBuild: true
            )
        }
    }
}
