
pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 45, unit: 'MINUTES')
        buildDiscarder(logRotator(
            numToKeepStr: '20',
            artifactNumToKeepStr: '10'
        ))
    }

    triggers {
        pollSCM('H/2 * * * *')
    }

    environment {
        NODE_VERSION = '24'
        EC2_APP_DIR = '/home/ubuntu/lexiskids-school-crm'
        BACKEND_SERVICE = 'lexiskids-backend'
        FRONTEND_SERVICE = 'lexiskids-frontend'
        BACKEND_HEALTH_URL = 'http://127.0.0.1:8080/actuator/health'
        FRONTEND_HEALTH_URL = 'http://127.0.0.1:3000/'
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm

                script {
                    env.GIT_COMMIT_SHORT =
                        sh(
                            script: 'git rev-parse --short HEAD',
                            returnStdout: true
                        ).trim()

                    echo "Building commit: ${env.GIT_COMMIT_SHORT}"
                }
            }
        }

        stage('Frontend Install') {
            steps {
                dir('frontend') {
                    sh '''
                        set -eu

                        node --version
                        npm --version

                        npm ci
                    '''
                }
            }
        }

        stage('Frontend Quality Checks') {
            steps {
                dir('frontend') {
                    sh '''
                        set -eu

                        npm run lint --if-present
                        npm run typecheck --if-present
                        npm run test --if-present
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

                        test -d .output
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

                        test -d target

                        JAR_FILE=$(find target \
                          -maxdepth 1 \
                          -type f \
                          -name '*.jar' \
                          ! -name '*-sources.jar' \
                          ! -name '*-javadoc.jar' \
                          ! -name '*-plain.jar' \
                          | head -n 1)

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

                    mkdir -p release

                    cp backend/target/lexiskids-app.jar release/
                    cp frontend-build.tar.gz release/

                    printf '%s\\n' "$GIT_COMMIT_SHORT" \
                      > release/COMMIT

                    tar -czf lexiskids-release.tar.gz \
                      -C release .

                    sha256sum lexiskids-release.tar.gz \
                      > lexiskids-release.sha256
                '''

                archiveArtifacts(
                    artifacts: 'lexiskids-release.*',
                    fingerprint: true
                )
            }
        }

        stage('Automatic Production Deployment') {
            when {
                branch 'master'
            }

            steps {
                withCredentials([
                    string(
                        credentialsId: 'EC2_HOST',
                        variable: 'EC2_HOST'
                    ),
                    string(
                        credentialsId: 'EC2_PORT',
                        variable: 'EC2_PORT'
                    ),
                    string(
                        credentialsId: 'EC2_USER',
                        variable: 'EC2_USER'
                    ),
                    sshUserPrivateKey(
                        credentialsId: 'EC2_SSH_KEY',
                        keyFileVariable: 'DEPLOY_KEY'
                    ),
                    file(
                        credentialsId: 'EC2_KNOWN_HOSTS',
                        variable: 'KNOWN_HOSTS_FILE'
                    )
                ]) {
                    sh '''
                        set -eu

                        SSH_DIR="$WORKSPACE/.ssh-deploy"

                        mkdir -p "$SSH_DIR"
                        chmod 700 "$SSH_DIR"

                        install -m 600 \
                          "$KNOWN_HOSTS_FILE" \
                          "$SSH_DIR/known_hosts"

                        ssh_opts="-i $DEPLOY_KEY \
                          -p $EC2_PORT \
                          -o BatchMode=yes \
                          -o IdentitiesOnly=yes \
                          -o StrictHostKeyChecking=yes \
                          -o UserKnownHostsFile=$SSH_DIR/known_hosts"

                        scp -i "$DEPLOY_KEY" \
                          -P "$EC2_PORT" \
                          -o StrictHostKeyChecking=yes \
                          -o UserKnownHostsFile="$SSH_DIR/known_hosts" \
                          lexiskids-release.tar.gz \
                          "$EC2_USER@$EC2_HOST:/tmp/lexiskids-release.tar.gz"

                        scp -i "$DEPLOY_KEY" \
                          -P "$EC2_PORT" \
                          -o StrictHostKeyChecking=yes \
                          -o UserKnownHostsFile="$SSH_DIR/known_hosts" \
                          lexiskids-release.sha256 \
                          "$EC2_USER@$EC2_HOST:/tmp/lexiskids-release.sha256"

                        ssh $ssh_opts "$EC2_USER@$EC2_HOST" \
                          'bash -s' <<'REMOTE'
                        set -Eeuo pipefail

                        APP_DIR="/home/ubuntu/lexiskids-school-crm"
                        RELEASE_DIR="$APP_DIR/releases"
                        RELEASE_ID="$(date -u +%Y%m%d%H%M%S)"
                        NEW_RELEASE="$RELEASE_DIR/$RELEASE_ID"

                        mkdir -p "$RELEASE_DIR"

                        cd /tmp
                        sha256sum -c lexiskids-release.sha256

                        mkdir -p "$NEW_RELEASE"
                        tar -xzf /tmp/lexiskids-release.tar.gz \
                          -C "$NEW_RELEASE"

                        test -s "$NEW_RELEASE/lexiskids-app.jar"
                        test -s "$NEW_RELEASE/frontend-build.tar.gz"

                        mkdir -p "$APP_DIR/shared"

                        if [ -L "$APP_DIR/current" ]; then
                            PREVIOUS_RELEASE=$(readlink -f \
                              "$APP_DIR/current")
                        else
                            PREVIOUS_RELEASE=""
                        fi

                        mkdir -p "$NEW_RELEASE/backend/target"
                        cp "$NEW_RELEASE/lexiskids-app.jar" \
                          "$NEW_RELEASE/backend/target/lexiskids-app.jar"

                        mkdir -p "$NEW_RELEASE/frontend"
                        tar -xzf "$NEW_RELEASE/frontend-build.tar.gz" \
                          -C "$NEW_RELEASE/frontend"

                        test -s "$NEW_RELEASE/frontend/.output/server/index.mjs"

                        ln -sfn "$NEW_RELEASE" "$APP_DIR/current.next"
                        mv -Tf "$APP_DIR/current.next" "$APP_DIR/current"

                        rollback() {
                            echo "Deployment failed. Rolling back."

                            if [ -n "$PREVIOUS_RELEASE" ] && \
                               [ -d "$PREVIOUS_RELEASE" ]; then
                                ln -sfn "$PREVIOUS_RELEASE" \
                                  "$APP_DIR/current.rollback"
                                mv -Tf "$APP_DIR/current.rollback" \
                                  "$APP_DIR/current"

                                sudo -n systemctl restart lexiskids-backend
                                sudo -n systemctl restart lexiskids-frontend
                            fi
                        }

                        if ! sudo -n systemctl restart lexiskids-backend; then
                            rollback
                            exit 1
                        fi

                        if ! sudo -n systemctl restart lexiskids-frontend; then
                            rollback
                            exit 1
                        fi

                        BACKEND_OK=0
                        FRONTEND_OK=0

                        for i in $(seq 1 30); do
                            if curl -fsS \
                              http://127.0.0.1:8080/actuator/health \
                              >/dev/null; then
                                BACKEND_OK=1
                            fi

                            if curl -fsS \
                              http://127.0.0.1:3000/ \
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
                            rollback
                            exit 1
                        fi

                        echo "Deployment successful: $RELEASE_ID"

                        find "$RELEASE_DIR" \
                          -mindepth 1 -maxdepth 1 \
                          -type d -mtime +7 \
                          ! -path "$NEW_RELEASE" \
                          -exec rm -rf {} +

                        rm -f /tmp/lexiskids-release.tar.gz
                        rm -f /tmp/lexiskids-release.sha256
REMOTE
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'LexisKids CRM pipeline completed successfully.'
        }

        failure {
            echo 'Pipeline failed. Check Jenkins console output.'
        }

        always {
            cleanWs(
                deleteDirs: true,
                notFailBuild: true
            )
        }
    }
}
