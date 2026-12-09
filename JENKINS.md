# Jenkins CI/CD — migration from GitHub Actions

CI/CD for this repository now runs on **Jenkins** (see `Jenkinsfile` at the
repo root). Nothing here depends on GitHub Actions runners, hosted or
self-hosted, so there is no Actions billing of any kind.

## What the Jenkins pipeline does

Identical to the previous Actions pipeline (`deploy.yml`):

1. **Frontend** — `npm ci`, lint, Vitest, production build, health-probe
   unit test, deployment commit marker, artifact archive.
2. **Backend** — Maven `clean verify` against PostgreSQL (service container)
   inside the `eclipse-temurin:21-jdk` Docker image, JAR archived.
3. **Deploy to EC2** — master-branch builds only: SSH to the production
   host, stop-safe deploy with automatic rollback, backend/frontend
   health checks, and verification that the live site serves the deployed
   commit.

## One-time Jenkins setup

1. **Credentials** (Manage Jenkins → Credentials → add each):
   | ID | Kind | Value |
   |----|------|-------|
   | `ec2-host` | Secret text | production EC2 hostname / IP |
   | `ec2-port` | Secret text | SSH port (e.g. `22`) |
   | `ec2-user` | Secret text | SSH user (e.g. `ubuntu`) |
   | `ec2-ssh-key` | SSH Username with private key | the EC2 deploy private key |

   These replace the GitHub secrets `EC2_HOST`, `EC2_PORT`, `EC2_USER`,
   `EC2_SSH_KEY`.

2. **Agent requirements**: any node with Docker (backend stage runs in a
   container) plus Node.js available on the agent for the frontend stage.
   No paid or metered services are involved.

3. **Pipeline job**: create a *Multibranch Pipeline* (or Pipeline) job
   pointing at this repository and the `Jenkinsfile` at the root. Branch
   deploys to production happen only for `master`.

4. **PostgreSQL service**: the backend stage assumes PostgreSQL is
   reachable at `localhost:5432` with database `school_crm`, user
   `school_crm`, password `school_crm_test_password`. Either run a
   `postgres:16` container published to the host network on the agent, or
   use the Jenkins "Docker agent" + service-sidecar pattern. The pipeline
   passes the connection details through the standard `DB_*` /
   `SPRING_DATASOURCE_*` environment variables, unchanged from Actions.

## GitHub Actions

The workflow files remain in the repository for reference but no runner
minutes are consumed by default: production deploy and all CI now flow
through Jenkins. If you want to silence Actions entirely, disable Actions
for the repository (Settings → Actions → General → Disable actions).
