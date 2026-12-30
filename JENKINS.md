LexiKids Jenkins CI/CD
Jenkins is the single CI/CD and production deployment authority for this repository. The pipeline definition is the root-level `Jenkinsfile`.
Pipeline behavior
A Jenkins Multibranch Pipeline should scan this repository and load the root `Jenkinsfile`.
Every branch and pull request: checkout, validate agent tools, frontend `npm ci` + lint + unit tests + production build + production-server HTTP smoke test, isolated PostgreSQL startup, backend Maven `clean verify`, and release artifact archiving.
`master` only: after every CI stage passes, Jenkins requests a human approval, deploys the exact tested artifacts to EC2, checks backend health (including database connectivity), checks frontend HTTP, verifies the public deployment commit marker, and automatically rolls back on failure.
A failed lint, unit test, Maven test, build, smoke test, or artifact validation blocks deployment.
CI uses a disposable PostgreSQL 16 container and a test-only JWT secret. Production DB credentials are never exposed to build/test stages.
Jenkins agent prerequisites
The agent executing the pipeline must have:
Git
Node.js 22.x and npm 10.x
Java 21 JDK
Docker CLI and access to a running Docker daemon
`curl`, `ssh`, `scp`, `tar`, and standard Bash utilities
The Docker daemon must permit the Jenkins agent to start and remove containers. Do not grant unrestricted Docker access to untrusted jobs; use a dedicated, protected Jenkins agent.
Required Jenkins plugins
Pipeline (Declarative Pipeline)
Multibranch Pipeline
Git
Credentials Binding
SSH Credentials
JUnit
Workspace Cleanup
Jenkins credentials
Create these credentials in Manage Jenkins → Credentials. The IDs must match exactly:
Credential ID	Jenkins kind	Value
`EC2_HOST`	Secret text	Production EC2 hostname or IP
`EC2_PORT`	Secret text	SSH port, normally `22`
`EC2_USER`	Secret text	SSH deployment user, normally `ubuntu`
`EC2_SSH_KEY`	SSH Username with private key	Private deployment key
`EC2_KNOWN_HOSTS`	Secret file	Pinned `known_hosts` line for the production host
`EC2_KNOWN_HOSTS` must be generated and fingerprint-verified by an administrator through a trusted channel. The pipeline uses strict host-key checking; it does not trust an unverified `ssh-keyscan` result at deployment time.
One-time EC2 prerequisites
The target host must already have:
`/home/ubuntu/lexiskids-school-crm/backend/*/target/`
`/home/ubuntu/lexiskids-school-crm/frontend/`
`/home/ubuntu/lexiskids-backups/` (the pipeline creates this if the deploy user has permission)
`lexiskids-auth-service.service`, `lexiskids-academic-service.service`, `lexiskids-finance-service.service`, `lexiskids-hr-reporting-service.service`, `lexiskids-api-gateway.service`, and `lexiskids-frontend.service` systemd units
API Gateway listening on `127.0.0.1:8080` routing `/api/**` (with `GET /api/public/health`) to domain services (`8081`–`8084`)
Frontend listening on `127.0.0.1:3000`
The deploy user must write to the application directories and have narrowly scoped passwordless sudo permission to restart/status the two named systemd services. Prefer a dedicated sudoers rule rather than unrestricted sudo.
Runtime environment variables and database/mail/storage secrets must be configured on EC2 (for example through systemd `EnvironmentFile` with restrictive permissions). They are not copied from Jenkins.
The backend health endpoint checks PostgreSQL connectivity. A deployment will roll back if the database is unavailable or the frontend/backend health checks fail.
Configure the Jenkins job
Create a Multibranch Pipeline job for this Git repository.
Configure the repository credentials/branch source and enable branch discovery and pull-request discovery as appropriate.
Set script path to `Jenkinsfile` (the default).
Configure a repository webhook to notify Jenkins on push/PR events, or enable periodic multibranch indexing as a fallback.
Protect `master` in source control: require successful Jenkins checks and review before merge.
Run a non-production branch build first. Validate the PostgreSQL container, frontend tests, Maven tests, and artifact outputs before enabling production credentials/approval.
Merge to `master`; after CI passes, an authorized Jenkins user must approve the production deployment stage.
Deployment and rollback notes
The pipeline deploys the exact artifacts built and tested in the same Jenkins run; it does not rebuild on EC2.
The pipeline keeps the five most recent deployment backups.
Database schema migrations are not automatically executed by this pipeline. Apply reviewed, backward-compatible database migrations through the project's approved database migration process before deploying code that requires them. Never run destructive production migrations automatically as part of an unreviewed deploy.
A rollback restores application artifacts only. It cannot reverse an already-applied database migration; migrations must be backward-compatible and have a separately tested recovery plan.
The external deployment marker is checked at `https://lexiskidscrm.duckdns.org/deployment.json`. Update `PRODUCTION_BASE_URL` in the Jenkinsfile if the production hostname changes.
GitHub Actions
The old misplaced workflow under `frontend/.github/workflows/` has been removed. This repository uses Jenkins only; no GitHub Actions workflow is required for CI/CD.
