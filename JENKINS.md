# Jenkins CI/CD — GitHub Actions fully removed

CI/CD for this repository runs exclusively on **Jenkins** (`Jenkinsfile` at
the repo root). All `.github/workflows` have been deleted, so GitHub Actions
can never start a job again — no billing, no queued runs, no
"Actions budget is preventing further use" errors.

## What the Jenkins pipeline does

Build and deploy only — **automated tests are intentionally not run** in the
pipeline (per product decision):

1. **Frontend build** — `npm ci`, production build, deployment commit
   marker, artifact archive.
2. **Backend build** — Maven `clean package -DskipTests` inside the
   `eclipse-temurin:21-jdk` Docker image, JAR archived (build-time DB/JWT
   credentials come from your existing repo secrets).
3. **Deploy to EC2** — master-branch builds only: SSH to the production
   host, stop-safe deploy with automatic rollback, backend/frontend
   health checks, and verification that the live site serves the deployed
   commit.

Deployment therefore relies on post-deploy health checks (backend
`/api/public/health`, frontend HTTP 200, live commit verification) plus the
automatic rollback rather than pre-deploy automated tests.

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

4. **Backend build credentials**: the backend build only needs `JWT_SECRET`,
   `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` supplied at build time (Maven
   packaging does not connect to the database). No test database or
   PostgreSQL service container is required any more.

## GitHub Actions

**Removed entirely.** The `.github/workflows` directory has been deleted
from the repository, so GitHub will never start a workflow run for this
repo again — regardless of billing or budget state. No repository setting
needs to be changed, though you can also disable Actions under
Settings → Actions → General as a belt-and-braces measure.
