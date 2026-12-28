/*
 * LexiKids School CRM — Jenkins CI/CD
 *
 * Required Jenkins agent tools:
 *   - Git, Node.js 22.x, npm 10.x, Java 21, Docker CLI/daemon, curl, SSH client
 *   - Jenkins plugins: Pipeline, Git, Credentials Binding, JUnit, Workspace Cleanup
 *
 * Multibranch behavior:
 *   - Every branch / PR: lint + frontend unit tests + frontend build + smoke test
 *     + PostgreSQL-backed Maven verify + artifact archive.
 *   - master only: manual production approval, deploy to EC2, health checks,
 *     and automatic rollback on failure.
 *
 * Jenkins credentials required for production deployment:
 *   EC2_HOST         Secret text
 *   EC2_PORT         Secret text (usually 22)
 *   EC2_USER         Secret text (usually ubuntu)
 *   EC2_SSH_KEY      SSH Username with private key
 *   EC2_KNOWN_HOSTS  Secret file containing the pinned known_hosts entry
 *
 * No production database/JWT credentials are used during CI. Tests use an
 * isolated disposable PostgreSQL container and a non-production JWT secret.
 */

pipeline {
    agent any

    options {
        timestamps()
        buildDiscarder(logRotator(numToKeepStr: '30', artifactNumToKeepStr: '10'))
        disableConcurrentBuilds()
        timeout(time: 90, unit: 'MINUTES')
        skipDefaultCheckout(true)
    }

    environment {
        CI = 'true'
        NITRO_PRESET = 'node-server'
        PRODUCTION_BASE_URL = 'https://lexiskidscrm.duckdns.org'
        APP_DIR = '/home/ubuntu/lexiskids-school-crm'
        BACKUP_BASE_DIR = '/home/ubuntu/lexiskids-backups'
        BACKEND_SERVICE = 'lexiskids-backend.service'
        FRONTEND_SERVICE = 'lexiskids-frontend.service'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                sh '''#!/usr/bin/env bash
                    set -Eeuo pipefail
                    echo "Commit: $(git rev-parse HEAD)"
                    echo "Branch: ${BRANCH_NAME:-${GIT_BRANCH:-unknown}}"
                '''
            }
        }

        stage('Validate Jenkins Agent') {
            steps {
                sh '''#!/usr/bin/env bash
                    set -Eeuo pipefail
                    command -v node
                    command -v npm
                    command -v java
                    command -v docker
                    command -v ssh
                    command -v scp
                    node --version
                    test "$(node -p 'process.versions.node.split(".")[0]')" = '22'
                    npm --version
                    java -version
                    java -XshowSettings:properties -version 2>&1 | grep -q 'java.specification.version = 21'
                    docker version --format '{{.Server.Version}}'
                    git --version
                '''
            }
        }

        stage('Frontend CI') {
            steps {
                sh '''#!/usr/bin/env bash
                    set -Eeuo pipefail
                    mkdir -p frontend/public
                    printf '{"commit":"%s"}\\n' "$(git rev-parse HEAD)" > frontend/public/deployment.json
                '''
                dir('frontend') {
                    sh 'npm ci --no-audit --no-fund'
                    sh 'npm run lint'
                    sh 'npm run test'
                    sh 'npm run build'
                    sh '''#!/usr/bin/env bash
                        set -Eeuo pipefail
                        test -s .output/server/index.mjs
                        test -d .output/public

                        # Start the actual production Nitro server and verify HTTP response.
                        HOST=127.0.0.1 NITRO_HOST=127.0.0.1 PORT=4173 NITRO_PORT=4173 \\
                          node .output/server/index.mjs > ../frontend-smoke.log 2>&1 &
                        SERVER_PID=$!
                        cleanup() {
                          kill "$SERVER_PID" 2>/dev/null || true
                          wait "$SERVER_PID" 2>/dev/null || true
                        }
                        trap cleanup EXIT

                        ready=false
                        for attempt in {1..30}; do
                          if curl --fail --silent --show-error --connect-timeout 2 --max-time 5 \\
                              http://127.0.0.1:4173/ -o /dev/null; then
                            ready=true
                            break
                          fi
                          if ! kill -0 "$SERVER_PID" 2>/dev/null; then
                            cat ../frontend-smoke.log
                            exit 1
                          fi
                          sleep 2
                        done
                        if [[ "$ready" != true ]]; then
                          cat ../frontend-smoke.log
                          echo 'Frontend production smoke test failed.' >&2
                          exit 1
                        fi
                        curl --fail --silent --show-error http://127.0.0.1:4173/deployment.json \\
                          | grep -F "$(git -C .. rev-parse HEAD)"
                        echo 'Frontend production smoke test passed.'
                    '''
                }
            }
            post {
                always {
                    archiveArtifacts artifacts: 'frontend-smoke.log', allowEmptyArchive: true
                }
            }
        }

        stage('Start disposable PostgreSQL') {
            steps {
                script {
                    env.PG_CONTAINER_NAME = "lexiskids-ci-postgres-${env.BUILD_NUMBER}"
                    sh '''#!/usr/bin/env bash
                        set -Eeuo pipefail
                        docker rm -f "$PG_CONTAINER_NAME" >/dev/null 2>&1 || true
                        docker run --detach --rm \\
                          --name "$PG_CONTAINER_NAME" \\
                          --env POSTGRES_DB=schoolcrm_test \\
                          --env POSTGRES_USER=postgres \\
                          --env POSTGRES_PASSWORD=postgres \\
                          --publish 127.0.0.1::5432 \\
                          postgres:16

                        for attempt in {1..40}; do
                          if docker exec "$PG_CONTAINER_NAME" pg_isready -U postgres -d schoolcrm_test >/dev/null 2>&1; then
                            break
                          fi
                          if [[ "$attempt" -eq 40 ]]; then
                            docker logs "$PG_CONTAINER_NAME" || true
                            echo 'PostgreSQL did not become ready.' >&2
                            exit 1
                          fi
                          sleep 2
                        done

                        docker port "$PG_CONTAINER_NAME" 5432/tcp \\
                          | awk -F: 'END { print $NF }' > .ci-postgres-port
                        test -s .ci-postgres-port
                    '''
                    env.PG_PORT = readFile('.ci-postgres-port').trim()
                }
            }
        }

        stage('Backend CI') {
            steps {
                withEnv([
                    "DB_URL=jdbc:postgresql://127.0.0.1:${env.PG_PORT}/schoolcrm_test",
                    'DB_USERNAME=postgres',
                    'DB_PASSWORD=postgres',
                    'SPRING_DATASOURCE_URL=jdbc:postgresql://127.0.0.1:' + env.PG_PORT + '/schoolcrm_test',
                    'SPRING_DATASOURCE_USERNAME=postgres',
                    'SPRING_DATASOURCE_PASSWORD=postgres',
                    'PARENT_TEST_DATABASE_URL=jdbc:postgresql://127.0.0.1:' + env.PG_PORT + '/schoolcrm_test',
                    'PARENT_TEST_DATABASE_USERNAME=postgres',
                    'PARENT_TEST_DATABASE_PASSWORD=postgres',
                    'DOC_TEST_DATABASE_URL=jdbc:postgresql://127.0.0.1:' + env.PG_PORT + '/schoolcrm_test',
                    'DOC_TEST_DATABASE_USERNAME=postgres',
                    'DOC_TEST_DATABASE_PASSWORD=postgres',
                    'DDL_AUTO=update',
                    'JWT_SECRET=VGhpc0lzRGV2ZWxvcG1lbnRPbmx5U2VjcmV0S2V5MzJC',
                    'APP_JWT_SECRET=VGhpc0lzRGV2ZWxvcG1lbnRPbmx5U2VjcmV0S2V5MzJC',
                    'SPRING_MAIL_USERNAME=',
                    'SPRING_MAIL_PASSWORD='
                ]) {
                    dir('backend') {
                        sh '''#!/usr/bin/env bash
                            set -Eeuo pipefail
                            chmod +x ./mvnw
                            ./mvnw --batch-mode --no-transfer-progress -DfailIfNoTests=true clean verify
                            test -s target/school-crm-backend-0.0.1-SNAPSHOT.jar
                        '''
                    }
                }
            }
            post {
                always {
                    junit testResults: 'backend/target/surefire-reports/*.xml', allowEmptyResults: true
                    archiveArtifacts artifacts: 'backend/target/surefire-reports/**', allowEmptyArchive: true
                }
            }
        }

        stage('Archive Release Artifacts') {
            steps {
                sh '''#!/usr/bin/env bash
                    set -Eeuo pipefail
                    test -s frontend/.output/server/index.mjs
                    test -d frontend/.output/public
                    test -s backend/target/school-crm-backend-0.0.1-SNAPSHOT.jar
                    mkdir -p release-artifacts
                    tar -czf release-artifacts/frontend-output.tar.gz -C frontend/.output .
                    cp backend/target/school-crm-backend-0.0.1-SNAPSHOT.jar release-artifacts/app.jar
                    sha256sum release-artifacts/* | tee release-artifacts/SHA256SUMS
                '''
                archiveArtifacts artifacts: 'release-artifacts/**', fingerprint: true, allowEmptyArchive: false
            }
        }

        stage('Approve Production Deployment') {
            when { branch 'master' }
            steps {
                timeout(time: 15, unit: 'MINUTES') {
                    input message: "Deploy commit ${env.GIT_COMMIT} to LexiKids production?", ok: 'Deploy to production'
                }
            }
        }

        stage('Deploy to EC2') {
            when { branch 'master' }
            steps {
                withCredentials([
                    string(credentialsId: 'EC2_HOST', variable: 'EC2_HOST'),
                    string(credentialsId: 'EC2_PORT', variable: 'EC2_PORT'),
                    string(credentialsId: 'EC2_USER', variable: 'EC2_USER'),
                    sshUserPrivateKey(credentialsId: 'EC2_SSH_KEY', keyFileVariable: 'DEPLOY_KEY'),
                    file(credentialsId: 'EC2_KNOWN_HOSTS', variable: 'KNOWN_HOSTS_FILE')
                ]) {
                    sh '''#!/usr/bin/env bash
                        set -Eeuo pipefail
                        SSH_DIR="${WORKSPACE}/.ssh-deploy"
                        mkdir -p "$SSH_DIR"
                        chmod 700 "$SSH_DIR"
                        install -m 600 "$KNOWN_HOSTS_FILE" "$SSH_DIR/known_hosts"

                        SSH_OPTS=(-i "$DEPLOY_KEY" -p "$EC2_PORT" \\
                          -o BatchMode=yes \\
                          -o IdentitiesOnly=yes \\
                          -o StrictHostKeyChecking=yes \\
                          -o UserKnownHostsFile="$SSH_DIR/known_hosts" \\
                          -o ConnectTimeout=15)

                        tar -czf release-artifacts/frontend-output.tar.gz -C frontend/.output .
                        scp -i "$DEPLOY_KEY" -P "$EC2_PORT" \\
                          -o StrictHostKeyChecking=yes \\
                          -o UserKnownHostsFile="$SSH_DIR/known_hosts" \\
                          release-artifacts/app.jar \\
                          "$EC2_USER@$EC2_HOST:/tmp/lexiskids-app-${BUILD_NUMBER}.jar"
                        scp -i "$DEPLOY_KEY" -P "$EC2_PORT" \\
                          -o StrictHostKeyChecking=yes \\
                          -o UserKnownHostsFile="$SSH_DIR/known_hosts" \\
                          release-artifacts/frontend-output.tar.gz \\
                          "$EC2_USER@$EC2_HOST:/tmp/lexiskids-frontend-${BUILD_NUMBER}.tar.gz"

                        ssh "${SSH_OPTS[@]}" "$EC2_USER@$EC2_HOST" \\
                          "DEPLOY_COMMIT='${GIT_COMMIT}' BUILD_NUMBER='${BUILD_NUMBER}' APP_DIR='${APP_DIR}' BACKUP_BASE_DIR='${BACKUP_BASE_DIR}' PRODUCTION_BASE_URL='${PRODUCTION_BASE_URL}' BACKEND_SERVICE='${BACKEND_SERVICE}' FRONTEND_SERVICE='${FRONTEND_SERVICE}' bash -s" <<'REMOTE'
set -Eeuo pipefail

BACKEND_JAR_NAME='school-crm-backend-0.0.1-SNAPSHOT.jar'
BACKEND_JAR_PATH="$APP_DIR/backend/target/$BACKEND_JAR_NAME"
FRONTEND_OUTPUT="$APP_DIR/frontend/.output"
FRONTEND_STAGE="$APP_DIR/frontend/.output.new-${BUILD_NUMBER}"
BACKUP_DIR="$BACKUP_BASE_DIR/deploy-${BUILD_NUMBER}-${DEPLOY_COMMIT}"
NEW_JAR="/tmp/lexiskids-app-${BUILD_NUMBER}.jar"
NEW_FRONTEND="/tmp/lexiskids-frontend-${BUILD_NUMBER}.tar.gz"

[[ "$DEPLOY_COMMIT" =~ ^[0-9a-f]{40,64}$ ]]
test -s "$NEW_JAR"
test -s "$NEW_FRONTEND"
test -d "$APP_DIR/backend/target"
test -d "$APP_DIR/frontend"
test "$(sudo -n systemctl show -p LoadState --value "$BACKEND_SERVICE")" = 'loaded'
test "$(sudo -n systemctl show -p LoadState --value "$FRONTEND_SERVICE")" = 'loaded'

mkdir -p "$BACKUP_DIR"
OLD_JAR_SAVED=false
OLD_FRONTEND_SAVED=false
DEPLOY_OK=false

if [[ -f "$BACKEND_JAR_PATH" ]]; then
  cp -a "$BACKEND_JAR_PATH" "$BACKUP_DIR/$BACKEND_JAR_NAME"
  OLD_JAR_SAVED=true
fi
if [[ -d "$FRONTEND_OUTPUT" ]]; then
  cp -a "$FRONTEND_OUTPUT" "$BACKUP_DIR/.output"
  OLD_FRONTEND_SAVED=true
fi

rollback() {
  local rc=$?
  trap - EXIT
  if [[ "$DEPLOY_OK" == true || "$rc" -eq 0 ]]; then return; fi
  echo 'Deployment failed; rolling back previous release.' >&2
  if [[ "$OLD_JAR_SAVED" == true ]]; then
    cp -a "$BACKUP_DIR/$BACKEND_JAR_NAME" "$BACKEND_JAR_PATH"
  else
    rm -f "$BACKEND_JAR_PATH"
  fi
  rm -rf "$FRONTEND_OUTPUT" "$FRONTEND_STAGE"
  if [[ "$OLD_FRONTEND_SAVED" == true ]]; then
    cp -a "$BACKUP_DIR/.output" "$FRONTEND_OUTPUT"
  fi
  sudo -n systemctl restart "$BACKEND_SERVICE" || true
  sudo -n systemctl restart "$FRONTEND_SERVICE" || true
  rm -f "$NEW_JAR" "$NEW_FRONTEND"
  exit "$rc"
}
trap rollback EXIT

install -m 0644 "$NEW_JAR" "$BACKEND_JAR_PATH.new"
mv -f "$BACKEND_JAR_PATH.new" "$BACKEND_JAR_PATH"
rm -rf "$FRONTEND_STAGE"
mkdir -p "$FRONTEND_STAGE"
tar -xzf "$NEW_FRONTEND" -C "$FRONTEND_STAGE"
test -s "$FRONTEND_STAGE/server/index.mjs"
test -d "$FRONTEND_STAGE/public"

rm -rf "$FRONTEND_OUTPUT"
mv "$FRONTEND_STAGE" "$FRONTEND_OUTPUT"
sudo -n systemctl restart "$BACKEND_SERVICE"
sudo -n systemctl restart "$FRONTEND_SERVICE"

backend_ok=false
for attempt in {1..30}; do
  if curl --fail --silent --show-error --connect-timeout 3 --max-time 5 \\
      http://127.0.0.1:8080/api/public/health \\
      | grep -q '"status"[[:space:]]*:[[:space:]]*"UP"'; then
    backend_ok=true
    break
  fi
  sleep 5
done
[[ "$backend_ok" == true ]]

frontend_ok=false
for attempt in {1..30}; do
  if curl --fail --silent --show-error --connect-timeout 3 --max-time 5 \\
      http://127.0.0.1:3000/ -o /dev/null; then
    frontend_ok=true
    break
  fi
  sleep 5
done
[[ "$frontend_ok" == true ]]

# Verify the externally served deployment marker matches this release.
public_marker="$(curl --fail --silent --show-error --retry 8 --retry-delay 5 \\
  --retry-connrefused "${PRODUCTION_BASE_URL}/deployment.json?commit=${DEPLOY_COMMIT}")"
grep -Fq "\"commit\":\"${DEPLOY_COMMIT}\"" <<<"$public_marker"

echo "$DEPLOY_COMMIT" > "$BACKUP_DIR/deployed-commit"
DEPLOY_OK=true
trap - EXIT
rm -f "$NEW_JAR" "$NEW_FRONTEND"

# Keep the five most recent successful deployment backups.
mapfile -t old_backups < <(find "$BACKUP_BASE_DIR" -mindepth 1 -maxdepth 1 \\
  -type d -name 'deploy-*' -printf '%T@ %p\\n' | sort -rn | awk 'NR > 5 { $1=""; sub(/^ /, ""); print }')
for old_backup in "${old_backups[@]}"; do rm -rf -- "$old_backup"; done

echo "Deployment successful: ${DEPLOY_COMMIT}"
REMOTE

                        # Independent public check from the Jenkins agent.
                        live_marker="$(curl --fail --silent --show-error --retry 8 --retry-delay 5 \\
                          --retry-connrefused "${PRODUCTION_BASE_URL}/deployment.json?commit=${GIT_COMMIT}")"
                        grep -Fq "${GIT_COMMIT}" <<<"$live_marker"
                    '''
                }
            }
            post {
                always {
                    sh 'rm -rf .ssh-deploy || true'
                }
            }
        }
    }

    post {
        always {
            sh '''#!/usr/bin/env bash
                set +e
                if [[ -n "${PG_CONTAINER_NAME:-}" ]]; then
                  docker rm -f "$PG_CONTAINER_NAME" >/dev/null 2>&1 || true
                fi
                rm -f .ci-postgres-port
            '''
            cleanWs(cleanWhenNotBuilt: false, deleteDirs: true)
        }
        failure {
            echo 'CI/CD failed. Production deployment is blocked unless all CI stages pass.'
        }
        success {
            echo 'CI stages passed. On master, production deployment also requires manual approval.'
        }
    }
}
