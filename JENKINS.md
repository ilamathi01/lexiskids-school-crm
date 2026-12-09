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

1. **Credentials** (Manage Jenkins → Credentials → add each). Use the
   **same names and values as your existing GitHub repository secrets**, so
   nothing has to be re-created — just re-entered once on the Jenkins side:

   | Jenkins credential ID | Kind | GitHub secret it replaces |
   |-----------------------|------|---------------------------|
   | `EC2_HOST`            | Secret text | `EC2_HOST` |
   | `EC2_PORT`            | Secret text | `EC2_PORT` |
   | `EC2_USER`            | Secret text | `EC2_USER` |
   | `EC2_SSH_KEY`         | SSH Username with private key (username = `EC2_USER`) | `EC2_SSH_KEY` |
   | `CI_JWT_SECRET`       | Secret text | `CI_JWT_SECRET` |
   | `DB_URL`              | Secret text | `DB_URL` |
   | `DB_USERNAME`         | Secret text | `DB_USERNAME` |
   | `DB_PASSWORD`         | Secret text | `DB_PASSWORD` |

   The pipeline binds these directly, so the backend stage uses your real
   `DB_URL` / `DB_USERNAME` / `DB_PASSWORD` and the deploy stage uses your
   real EC2 values — identical to what Actions did.

   `OPENAI_API_KEY` is only used by the optional AI-repair workflow
   (`ai-repair.yml`), which stays on GitHub Actions if you ever run it
   manually; add it as a Jenkins credential too only if you move that
   job over.

2. **Agent requirements**: any node with Docker (backend stage runs in a
   container) plus Node.js available on the agent for the frontend stage.
   No paid or metered services are involved.

3. **Pipeline job**: create a *Multibranch Pipeline* (or Pipeline) job
   pointing at this repository and the `Jenkinsfile` at the root. Branch
   deploys to production happen only for `master`.

4. **PostgreSQL service**: the backend stage connects with the `DB_URL`,
   `DB_USERNAME` and `DB_PASSWORD` credentials you provide (your existing
   GitHub secret values). Point `DB_URL` at a `postgres:16` container
   published on the agent host, or at any test PostgreSQL instance the
   agent can reach. The pipeline passes them through the standard
   `SPRING_DATASOURCE_*` / `PARENT_TEST_DATABASE_*` environment variables,
   unchanged from Actions.

## GitHub Actions

The workflow files remain in the repository for reference but no runner
minutes are consumed by default: production deploy and all CI now flow
through Jenkins. If you want to silence Actions entirely, disable Actions
for the repository (Settings → Actions → General → Disable actions).
