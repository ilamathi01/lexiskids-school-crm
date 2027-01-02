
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
        DOMAIN = 'lexiskidscrm.duckdns.org'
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
                // Only AWS access is needed. DB/JWT/mail/S3 secrets stay on the server in
                // /etc/lexiskids/services.env and are never handled by Jenkins.
                withCredentials([
                    string(credentialsId: 'AWS_ACCESS_KEY_ID', variable: 'AWS_ACCESS_KEY_ID'),
                    string(credentialsId: 'AWS_SECRET_ACCESS_KEY', variable: 'AWS_SECRET_ACCESS_KEY'),
                    string(credentialsId: 'EC2_INSTANCE_ID', variable: 'EC2_INSTANCE_ID'),
                    string(credentialsId: 'DEPLOY_BUCKET', variable: 'DEPLOY_BUCKET')
                ]) {
                    sh '''
                        set -eu
                        set +x

                        export AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_DEFAULT_REGION
                        aws sts get-caller-identity >/dev/null

                        RELEASE_PREFIX="s3://$DEPLOY_BUCKET/deploy/releases/$RELEASE_KEY"
                        aws s3 cp --only-show-errors lexiskids-release.tar.gz "$RELEASE_PREFIX/lexiskids-release.tar.gz"
                        aws s3 cp --only-show-errors deploy/ec2-deploy.sh "$RELEASE_PREFIX/ec2-deploy.sh"

                        # Presigned URLs: the server downloads with curl, no AWS CLI or extra IAM needed there.
                        RELEASE_URL="$(aws s3 presign "$RELEASE_PREFIX/lexiskids-release.tar.gz" --expires-in 3600)"
                        SCRIPT_URL="$(aws s3 presign "$RELEASE_PREFIX/ec2-deploy.sh" --expires-in 3600)"
                        RELEASE_SHA="$(cut -d' ' -f1 lexiskids-release.sha256)"
                        SCRIPT_SHA="$(sha256sum deploy/ec2-deploy.sh | cut -d' ' -f1)"

                        BOOTSTRAP_COMMAND="set -eu
curl -fsS --retry 3 -o /tmp/lexiskids-ec2-deploy.sh '$SCRIPT_URL'
echo '$SCRIPT_SHA  /tmp/lexiskids-ec2-deploy.sh' | sha256sum -c -
bash /tmp/lexiskids-ec2-deploy.sh '$RELEASE_URL' '$RELEASE_SHA' '$RELEASE_KEY' '$COMMIT_ID'
rm -f /tmp/lexiskids-ec2-deploy.sh"

                        PARAMETERS="$(jq -n --arg command "$BOOTSTRAP_COMMAND" '{commands: [$command]}')"

                        COMMAND_ID="$(
                            aws ssm send-command \
                                --instance-ids "$EC2_INSTANCE_ID" \
                                --document-name AWS-RunShellScript \
                                --comment "LexisKids deployment $RELEASE_KEY" \
                                --timeout-seconds 1800 \
                                --parameters "$PARAMETERS" \
                                --query 'Command.CommandId' \
                                --output text
                        )"
                        echo "SSM command ID: $COMMAND_ID"

                        STATUS="Pending"
                        for attempt in $(seq 1 180); do
                            STATUS="$(
                                aws ssm get-command-invocation \
                                    --command-id "$COMMAND_ID" \
                                    --instance-id "$EC2_INSTANCE_ID" \
                                    --query 'Status' \
                                    --output text 2>/dev/null || echo Pending
                            )"
                            echo "Deployment status: $STATUS"
                            case "$STATUS" in
                                Success|Failed|Cancelled|TimedOut|Cancelling|Undeliverable|Terminated) break ;;
                            esac
                            sleep 10
                        done

                        aws ssm get-command-invocation \
                            --command-id "$COMMAND_ID" \
                            --instance-id "$EC2_INSTANCE_ID" \
                            --query '[StandardOutputContent, StandardErrorContent]' \
                            --output text || true

                        if [ "$STATUS" != "Success" ]; then
                            echo "Deployment did not succeed (status: $STATUS). Production was rolled back to the previous version."
                            exit 1
                        fi

                        SITE_STATUS="$(curl -s -o /dev/null -w '%{http_code}' "https://$DOMAIN/auth" || true)"
                        echo "Public site https://$DOMAIN/auth -> HTTP $SITE_STATUS"
                        [ "$SITE_STATUS" = "200" ]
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
