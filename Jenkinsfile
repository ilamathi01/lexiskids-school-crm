// School CRM CI/CD — migrated from GitHub Actions (.github/workflows/deploy.yml).
// Required Jenkins credentials (Manage Jenkins → Credentials) — same values as
// the repository secrets previously stored on GitHub:
//   EC2_HOST / ec2-host      : Secret text — production EC2 hostname / IP
//   EC2_PORT / ec2-port      : Secret text — SSH port (default 22)
//   EC2_USER / ec2-user      : Secret text — SSH user (e.g. ubuntu)
//   EC2_SSH_KEY / ec2-ssh-key: SSH username with private key — deploy key
//   CI_JWT_SECRET            : Secret text — backend JWT signing secret
//   DB_URL                   : Secret text — e.g. jdbc:postgresql://localhost:5432/school_crm
//   DB_USERNAME              : Secret text
//   DB_PASSWORD              : Secret text
//   OPENAI_API_KEY           : Secret text — only needed for the AI-repair workflow
// Required node: any agent with Docker (for the backend container + postgres).
pipeline {
    agent any

    options {
        timestamps()
        buildDiscarder(logRotator(numToKeepStr: '30', artifactNumToKeepStr: '10'))
        disableConcurrentBuilds()
        timeout(time: 90, unit: 'MINUTES')
    }

    environment {
        CI = 'true'
        JWT_EXPIRATION_MS = '3600000'
        DDL_AUTO = 'update'
        MAIL_HOST = 'smtp.gmail.com'
        MAIL_PORT = '587'
        MAIL_USERNAME = ''
        MAIL_PASSWORD = ''
        MAIL_FROM = ''
        PORT = '8080'
    }

    stages {

        // =====================================================
        // FRONTEND CI
        // =====================================================
        stage('Frontend — install, lint, test, build') {
            steps {
                dir('frontend') {
                    sh 'npm ci'
                    sh 'npm run lint'
                    sh 'CI=true npm test -- --run'
                    sh 'npm run build'
                }
                sh 'node --test infrastructure/monitoring/health.test.mjs'
                // Deployment commit marker
                sh '''mkdir -p frontend/public
                      printf '{"commit":"%s"}\\n' "$(git rev-parse HEAD)" > frontend/public/deployment.json'''
                archiveArtifacts artifacts: 'frontend/.output/**', fingerprint: true, allowEmptyArchive: false
            }
        }

        // =====================================================
        // BACKEND CI (PostgreSQL service). DB and JWT values come
        // from the Jenkins credentials mirrored from GitHub secrets.
        // =====================================================
        stage('Backend — Maven tests and build') {
            agent {
                docker {
                    image 'eclipse-temurin:21-jdk'
                    args '''--network host
                            -e DB_URL
                            -e DB_USERNAME
                            -e DB_PASSWORD
                            -e SPRING_DATASOURCE_URL
                            -e SPRING_DATASOURCE_USERNAME
                            -e SPRING_DATASOURCE_PASSWORD
                            -e PARENT_TEST_DATABASE_URL
                            -e PARENT_TEST_DATABASE_USERNAME
                            -e PARENT_TEST_DATABASE_PASSWORD
                            -e DDL_AUTO
                            -e JWT_SECRET
                            -e JWT_EXPIRATION_MS
                            -e MAIL_HOST
                            -e MAIL_PORT
                            -e MAIL_USERNAME
                            -e MAIL_PASSWORD
                            -e MAIL_FROM
                            -e PORT'''
                }
            }
            steps {
                withCredentials([
                    string(credentialsId: 'CI_JWT_SECRET', variable: 'JWT_SECRET'),
                    string(credentialsId: 'DB_URL',        variable: 'SPRING_DATASOURCE_URL'),
                    string(credentialsId: 'DB_USERNAME',   variable: 'SPRING_DATASOURCE_USERNAME'),
                    string(credentialsId: 'DB_PASSWORD',   variable: 'SPRING_DATASOURCE_PASSWORD')
                ]) {
                dir('backend') {
                    sh 'chmod +x ./mvnw'
                    sh './mvnw --batch-mode --no-transfer-progress clean verify | tee backend-test.log'
                    sh '''mkdir -p ../backend-artifact
                          JAR_FILE="$(find target -maxdepth 1 -type f -name '*.jar' ! -name '*.original' -print -quit)"
                          if [ -z "$JAR_FILE" ]; then echo "ERROR: Backend JAR not found"; exit 1; fi
                          cp "$JAR_FILE" ../backend-artifact/app.jar'''
                }
                archiveArtifacts artifacts: 'backend-artifact/app.jar,backend/backend-test.log,backend/target/surefire-reports/**', fingerprint: true
                }
            }
        }

        // =====================================================
        // PRODUCTION CD — deploy to EC2 (master branch only)
        // =====================================================
        stage('Deploy to EC2') {
            when {
                allOf {
                    expression { env.BRANCH_NAME == 'master' }
                    // frontend/backend stages always run; keep this true for push builds
                    expression { return true }
                }
            }
            steps {
                withCredentials([
                    string(credentialsId: 'EC2_HOST',    variable: 'EC2_HOST'),
                    string(credentialsId: 'EC2_PORT',    variable: 'EC2_PORT'),
                    string(credentialsId: 'EC2_USER',    variable: 'EC2_USER'),
                    sshUserPrivateKey(credentialsId: 'EC2_SSH_KEY', keyFileVariable: 'DEPLOY_KEY')
                ]) {
                    stage('Configure SSH') {
                        sh '''set -euo pipefail
                              mkdir -p ~/.ssh && chmod 700 ~/.ssh
                              printf '%s\\n' "$DEPLOY_KEY" > ~/.ssh/deploy_key
                              chmod 600 ~/.ssh/deploy_key
                              ssh-keyscan -p "$EC2_PORT" "$EC2_HOST" >> ~/.ssh/known_hosts
                              chmod 600 ~/.ssh/known_hosts'''
                    }

                    stage('Inspect existing backend service') {
                        sh '''ssh -i ~/.ssh/deploy_key -p "$EC2_PORT" "$EC2_USER@$EC2_HOST" 'bash -se' <<'REMOTE'
set -euo pipefail
unit_active="$(systemctl is-active lexiskids-backend.service 2>/dev/null || true)"
frontend_active="$(systemctl is-active lexiskids-frontend.service 2>/dev/null || true)"
echo "lexiskids-backend.service: $unit_active"
echo "lexiskids-frontend.service: $frontend_active"
if [[ "$unit_active" != "active" || "$frontend_active" != "active" ]]; then
  echo "ERROR: Both lexiskids services must be active before deployment." >&2
  exit 1
fi
test -d /home/ubuntu/lexiskids-school-crm/backend/target
test -d /home/ubuntu/lexiskids-school-crm/frontend
test -w /home/ubuntu/lexiskids-school-crm/backend/target
test -w /home/ubuntu/lexiskids-school-crm/frontend
REMOTE
'''
                    }

                    stage('Copy deployment files') {
                        sh '''set -euo pipefail
                              tar -czf frontend.tar.gz -C frontend/.output .
                              scp -i ~/.ssh/deploy_key -P "$EC2_PORT" backend-artifact/app.jar "$EC2_USER@$EC2_HOST:/tmp/school-crm-app.jar"
                              scp -i ~/.ssh/deploy_key -P "$EC2_PORT" frontend.tar.gz "$EC2_USER@$EC2_HOST:/tmp/school-crm-frontend.tar.gz"'''
                    }

                    stage('Deploy application on EC2') {
                        sh '''ssh -i ~/.ssh/deploy_key -p "$EC2_PORT" "$EC2_USER@$EC2_HOST" "DEPLOY_COMMIT=$(git rev-parse HEAD) bash -se" <<'REMOTE'
set -euo pipefail
APP_DIR="/home/ubuntu/lexiskids-school-crm"
BACKUP_BASE_DIR="/home/ubuntu/lexiskids-backups"
BACKEND_JAR_NAME="school-crm-backend-0.0.1-SNAPSHOT.jar"
BACKEND_JAR_PATH="$APP_DIR/backend/target/$BACKEND_JAR_NAME"
FRONTEND_OUTPUT="$APP_DIR/frontend/.output"
FRONTEND_STAGE="$APP_DIR/frontend/.output.new"
BACKUP_DIR="$BACKUP_BASE_DIR/deploy-${DEPLOY_COMMIT}-$(date -u +%Y%m%dT%H%M%SZ)"

DEPLOY_SUCCESS=false
BACKUP_JAR_EXISTS=false
BACKUP_FRONTEND_EXISTS=false
mkdir -p "$BACKUP_BASE_DIR" "$BACKUP_DIR"

if [[ -f "$BACKEND_JAR_PATH" ]]; then
  cp -a "$BACKEND_JAR_PATH" "$BACKUP_DIR/$BACKEND_JAR_NAME"
  BACKUP_JAR_EXISTS=true
fi
if [[ -d "$FRONTEND_OUTPUT" ]]; then
  cp -a "$FRONTEND_OUTPUT" "$BACKUP_DIR/.output"
  BACKUP_FRONTEND_EXISTS=true
fi

rollback() {
  exit_code=$?
  trap - EXIT
  if [[ "$DEPLOY_SUCCESS" == true || "$exit_code" -eq 0 ]]; then return; fi
  echo "Deployment failed; restoring the previous release."
  if [[ "$BACKUP_JAR_EXISTS" == true ]]; then
    cp -a "$BACKUP_DIR/$BACKEND_JAR_NAME" "$BACKEND_JAR_PATH"
  else
    rm -f "$BACKEND_JAR_PATH"
  fi
  rm -rf "$FRONTEND_OUTPUT"
  if [[ "$BACKUP_FRONTEND_EXISTS" == true ]]; then
    cp -a "$BACKUP_DIR/.output" "$FRONTEND_OUTPUT"
  fi
  sudo systemctl restart lexiskids-backend.service || true
  sudo systemctl restart lexiskids-frontend.service || true
  rm -f /tmp/school-crm-app.jar /tmp/school-crm-frontend.tar.gz
  exit "$exit_code"
}
trap rollback EXIT

cp /tmp/school-crm-app.jar "$BACKEND_JAR_PATH.tmp"
mv "$BACKEND_JAR_PATH.tmp" "$BACKEND_JAR_PATH"

rm -rf "$FRONTEND_STAGE"
mkdir -p "$FRONTEND_STAGE"
tar -xzf /tmp/school-crm-frontend.tar.gz -C "$FRONTEND_STAGE"
test -s "$FRONTEND_STAGE/server/index.mjs"

rm -rf "$FRONTEND_OUTPUT"
mv "$FRONTEND_STAGE" "$FRONTEND_OUTPUT"

sudo systemctl restart lexiskids-backend.service
sudo systemctl restart lexiskids-frontend.service

backend_healthy=false
for attempt in {1..30}; do
  if curl --fail --silent --show-error --connect-timeout 3 --max-time 5 \\
       http://127.0.0.1:8080/api/public/health | grep -q '"status"[[:space:]]*:[[:space:]]*"UP"'; then
    backend_healthy=true
    break
  fi
  sleep 5
done
if [[ "$backend_healthy" != true ]]; then
  echo "Backend health check failed after deployment." >&2
  exit 1
fi

frontend_healthy=false
for attempt in {1..30}; do
  if curl --fail --silent --show-error --connect-timeout 3 --max-time 5 \\
       http://127.0.0.1:3000/ -o /dev/null; then
    frontend_healthy=true
    break
  fi
  sleep 5
done
if [[ "$frontend_healthy" != true ]]; then
  echo "Frontend health check failed after deployment." >&2
  exit 1
fi

test -s "$FRONTEND_OUTPUT/public/deployment.json"
DEPLOY_SUCCESS=true
trap - EXIT

rm -f /tmp/school-crm-app.jar /tmp/school-crm-frontend.tar.gz

mapfile -t OLD_BACKUPS < <(
  find "$BACKUP_BASE_DIR" -mindepth 1 -maxdepth 1 \\
    -type d -name 'deploy-*' -printf '%T@ %p\\n' \\
    | sort -rn | awk 'NR > 5 { print $2 }'
)
for OLD_BACKUP in "${OLD_BACKUPS[@]}"; do
  rm -rf "$OLD_BACKUP"
done
REMOTE
'''
                    }

                    stage('Verify backend health') {
                        sh '''ssh -i ~/.ssh/deploy_key -p "$EC2_PORT" "$EC2_USER@$EC2_HOST" \\
                              'curl --fail --silent --show-error --retry 12 --retry-delay 5 --retry-connrefused http://localhost:8080/api/public/health'
'''
                    }

                    stage('Verify live website commit') {
                        sh '''set -euo pipefail
                              SHA="$(git rev-parse HEAD)"
                              deployment="$(curl --fail --silent --show-error --retry 10 --retry-delay 5 --retry-connrefused "https://lexiskidscrm.duckdns.org/deployment.json?sha=$SHA")"
                              if ! grep -Fq "\\"commit\\":\\"$SHA\\"" <<<"$deployment"; then
                                echo "Live website does not report the deployed commit $SHA." >&2
                                exit 1
                              fi'''
                    }
                }
            }
            post {
                always {
                    sh 'rm -f ~/.ssh/deploy_key frontend.tar.gz || true'
                }
            }
        }
    }

    post {
        always {
            cleanWs(cleanWhenNotBuilt: false, deleteDirs: true)
        }
    }
}
