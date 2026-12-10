// School CRM CI/CD — build and deploy via Jenkins (no GitHub Actions, no automated test stages).
// Pipeline: frontend build → backend build (Docker) → deploy to EC2.
//
// Required Jenkins credentials (Manage Jenkins → Credentials) — same values as
// the repository secrets previously stored on GitHub:
//   EC2_HOST      : Secret text — production EC2 hostname / IP
//   EC2_PORT      : Secret text — SSH port (default 22)
//   EC2_USER      : Secret text — SSH user (e.g. ubuntu)
//   EC2_SSH_KEY   : SSH username with private key — deploy key
//   CI_JWT_SECRET : Secret text — backend JWT signing secret (build-time only)
//   DB_URL        : Secret text — e.g. jdbc:postgresql://localhost:5432/school_crm
//   DB_USERNAME   : Secret text
//   DB_PASSWORD   : Secret text
//
// Note: per product decision this pipeline does NOT run automated tests; it
// builds both applications and deploys to the EC2 production host.
pipeline {
    agent any

    options {
        timestamps()
        buildDiscarder(logRotator(numToKeepStr: '30', artifactNumToKeepStr: '10'))
        disableConcurrentBuilds()
        timeout(time: 60, unit: 'MINUTES')
    }

    environment {
        CI = 'true'
    }

    stages {

        // =====================================================
        // FRONTEND BUILD
        // =====================================================
        stage('Frontend build') {
            steps {
                // Nitro snapshots public assets at build time — write the marker
                // before the build or /deployment.json will 404 after deploy.
                sh '''mkdir -p frontend/public
                      printf '{"commit":"%s"}\\n' "$(git rev-parse HEAD)" > frontend/public/deployment.json'''
                dir('frontend') {
                    sh 'npm ci'
                    sh 'npm run build'
                }
                archiveArtifacts artifacts: 'frontend/.output/**', fingerprint: true, allowEmptyArchive: false
            }
        }

        // =====================================================
        // BACKEND BUILD (Docker, build-only)
        // =====================================================
        stage('Backend build') {
            agent {
                docker {
                    image 'eclipse-temurin:21-jdk'
                    args '-e CI=true'
                }
            }
            steps {
                withCredentials([
                    string(credentialsId: 'CI_JWT_SECRET', variable: 'JWT_SECRET'),
                    string(credentialsId: 'DB_URL',        variable: 'DB_URL'),
                    string(credentialsId: 'DB_USERNAME',   variable: 'DB_USERNAME'),
                    string(credentialsId: 'DB_PASSWORD',   variable: 'DB_PASSWORD')
                ]) {
                    dir('backend') {
                        sh 'chmod +x ./mvnw'
                        sh 'DDL_AUTO=none ./mvnw --batch-mode --no-transfer-progress clean package -DskipTests'
                        sh '''mkdir -p ../backend-artifact
                              JAR_FILE="$(find target -maxdepth 1 -type f -name '*.jar' ! -name '*.original' -print -quit)"
                              if [ -z "$JAR_FILE" ]; then echo "ERROR: Backend JAR not found"; exit 1; fi
                              cp "$JAR_FILE" ../backend-artifact/app.jar'''
                    }
                }
                archiveArtifacts artifacts: 'backend-artifact/app.jar', fingerprint: true
            }
        }

        // =====================================================
        // PRODUCTION DEPLOY — EC2 (master branch only)
        // =====================================================
        stage('Deploy to EC2') {
            when { expression { env.BRANCH_NAME == 'master' } }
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

                    stage('Inspect production services') {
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

                    stage('Verify deployment') {
                        sh '''ssh -i ~/.ssh/deploy_key -p "$EC2_PORT" "$EC2_USER@$EC2_HOST" \\
                              'curl --fail --silent --show-error --retry 12 --retry-delay 5 --retry-connrefused http://localhost:8080/api/public/health'
'''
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
