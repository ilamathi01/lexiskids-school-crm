# LexisKids Jenkins CI/CD

Jenkins builds, tests and deploys this repository with the root `Jenkinsfile`.
Once it is set up, no manual deployment is needed. A push to `master` is picked up within about 2 minutes (`pollSCM`) and goes live if every check passes.

## Pipeline

Every branch:

1. Checkout.
2. Check the agent tools (Java 21, Node 24, AWS CLI, `jq`, `curl`).
3. Frontend: `npm ci`, lint, unit tests, build.
4. Backend: `./mvnw clean verify` builds all 5 services and runs their tests.
5. Package `lexiskids-release.tar.gz` and its sha256. It contains:
   - the 5 service jars
   - the frontend `.output`
   - `init-schemas.sql`
   - the SQL files in `backend/db/manual`

`master` only, after everything above passes:

1. Upload the release and `deploy/ec2-deploy.sh` to `s3://<DEPLOY_BUCKET>/deploy/releases/<build>-<commit>/`.
2. Run the script on the EC2 instance with AWS SSM Run Command. There is no SSH, no port 22 and no `.pem` key. The server downloads the files with presigned URLs.
3. On the server, the script:
   - verifies the checksum and backs up the database (`pg_dump`)
   - makes sure the 4 schemas exist
   - applies new SQL migrations once each, tracked in `public.schema_migrations`
   - backs up the current jars and frontend
   - installs the new ones and restarts the services
   - health-checks all 5 services, the frontend, and a login probe
   - rolls back to the previous version automatically if anything fails
4. Jenkins checks that `https://lexiskidscrm.duckdns.org/auth` returns 200.

If lint, a test, the build or a health check fails, production keeps running the previous version.

## Jenkins credentials (Manage Jenkins → Credentials, kind "Secret text")

| ID | Value |
|---|---|
| `AWS_ACCESS_KEY_ID` | Access key of the deploy IAM user |
| `AWS_SECRET_ACCESS_KEY` | Its secret key |
| `EC2_INSTANCE_ID` | `i-06d8e8211a8df1589` |
| `DEPLOY_BUCKET` | `lexiskids-school-crm-docs-998584383172` |

Database, JWT, mail and S3 settings are not stored in Jenkins. They live only on the server in `/etc/lexiskids/services.env` (root only, mode 600).

The deploy IAM user needs only:
- `s3:PutObject` and `s3:GetObject` on `<DEPLOY_BUCKET>/deploy/*`
- `ssm:SendCommand` on the instance and on the `AWS-RunShellScript` document
- `ssm:GetCommandInvocation`
- `sts:GetCallerIdentity`

## Jenkins agent

- Git, Java 21 JDK, Node.js 24 with npm
- AWS CLI v2, `jq`, `curl`, `tar`, `sha256sum`
- Plugins: Pipeline, Git, Credentials Binding, Timestamper, Workspace Cleanup

## Production layout (already set up)

| Service | Port | DB schema |
|---|---|---|
| api-gateway | 8080 (nginx sends `/api/` here) | none |
| auth-service | 8081 | `auth_service` |
| academic-service | 8082 | `academic_service` |
| finance-service | 8083 | `finance_service` |
| hr-reporting-service | 8084 | `hr_service` |
| frontend (Node) | 3000 | none |

- Jars are in `/home/ubuntu/lexiskids-school-crm/services/<service>.jar`.
- The frontend is in `/home/ubuntu/lexiskids-school-crm/frontend/.output`.
- The systemd units are `lexiskids-<service>` and `lexiskids-frontend`.
- Backups go to `/home/ubuntu/lexiskids-backups`, keeping the newest 7 of each kind.
- `/home/ubuntu/lexiskids-school-crm/DEPLOYED_COMMIT` holds the commit that is live.

## Database changes

- Add a new file in `backend/db/manual/` named `YYYYMMDD_description.sql`.
- Always schema-qualify table names, for example `finance_service.crm_expenses`. Use `IF NOT EXISTS` and keep each change backward compatible.
- Never edit a migration after it has been deployed; add a new one.
- The files that exist now were applied before CI existed. The first Jenkins deploy records them as applied and does not run them again.
- A rollback restores the app only, not the database. Every deploy takes a database backup first.
