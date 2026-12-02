# LexisKids CRM CI/CD

This repository uses `.github/` for feature-aware validation and CI/CD.

## Feature inventory

| Feature | Frontend | Backend |
|---|---|---|
| Authentication | Cloud auth, login, signup, password reset, local demo route | Auth, registration, password reset, JWT |
| Dashboard | Role-based summary dashboard | Dashboard summary |
| Students | Student profiles and private documents | Student CRUD |
| Admissions / enquiries | Enquiry pipeline | Enquiry CRUD |
| Attendance | Class and daycare attendance reports | Attendance CRUD and class register |
| Fees / payments | Fees, daycare bills and payments | Fees, fee structures and payments |
| Daycare | Care sessions, linked bills and monthly report | Daycare packages |
| Expenses | Expense records and attachments | Expense CRUD |
| Staff / salaries | Staff directory and payslips | Staff and salary CRUD |
| Calendar | Month and event management | Calendar CRUD |
| Reports | Period and category reports | Report endpoints |
| Communication | Message templates and messages | Message and template CRUD |
| Parents / classes / tuition | Parent and tuition views | Parent, class and tuition APIs |
| Health / admin approval | Public health and admin approval UI/API | Health and user approval endpoints |
| Shared infrastructure | Shell, routing, stores and UI | Security, configuration and exception handling |

There is currently no AI, LLM, RAG, chatbot or model-provider implementation, so AI testing is intentionally not applicable.

## Structure

- Runnable GitHub Actions workflows are directly under `.github/workflows/`.
- Feature plans and manifests are under `.github/features/<feature>/`.
- `.github/manifests/feature-registry.json` is the source of truth for registered features.
- `.github/manifests/frontend-source-manifest.json` and `backend-source-manifest.json` map application areas to real source paths.
- Feature frontend/backend JSON manifests live beside feature documentation.

GitHub Actions only discovers workflows directly inside `.github/workflows/`; nested feature workflow files are documentation or reusable configuration, not automatic entrypoints.

## Local checks

```bash
bash .github/scripts/validate-feature-manifests.sh
bash .github/scripts/run-all-feature-checks.sh
bash .github/scripts/validate-workflows.sh
cd frontend && npm ci && npm run lint && npm test && npm run build
cd backend && ./mvnw --batch-mode clean verify
```

The feature backend runner executes the repository Maven suite. It does not claim feature-specific coverage unless dedicated backend tests are mapped.

## Adding a feature

1. Add the feature to `.github/manifests/feature-registry.json`.
2. Add real source paths to the frontend or backend source manifest.
3. Add `frontend/test-manifest.json`, `backend/test-manifest.json`, and an integration plan where applicable.
4. Add the feature directory documentation and a workflow entrypoint only if it provides separate CI behavior.
5. Run the manifest validator before opening a pull request.

## CI and secrets

The main workflow runs manifest validation, frontend lint/test/build, and PostgreSQL-backed backend verification. Deployment secrets are documented in the deploy workflow and include database credentials, JWT configuration, mail settings, EC2 host/port/user, SSH key and environment configuration.

Never put real credentials in manifests or test source. CI-only JWT/database values must be non-production test values.

## Debugging failures

- Start with `.github/scripts/validate-feature-manifests.sh`.
- For frontend failures, run `cd frontend && npm test -- --runInBand`.
- For backend failures, run `cd backend && ./mvnw --batch-mode clean verify`.
- Read Maven Surefire reports in `backend/target/surefire-reports/`.
- Deployment is only performed from the `master` branch after frontend and backend jobs pass.
