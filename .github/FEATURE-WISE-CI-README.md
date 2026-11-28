# Complete feature-wise frontend/backend scripts and workflows

## Structure
- `.github/scripts/`: shared script runners and manifest validator
- `.github/features/<feature>/frontend/`: frontend source manifest + runnable script
- `.github/features/<feature>/backend/`: backend source manifest + runnable script
- `.github/features/<feature>/tests/`: existing test manifests
- `.github/workflows/feature-<feature>.yml`: active feature workflow at workflow root
- `.github/workflows/crm-test-suite.yml`: full existing test suite (lint, all frontend tests, build, Maven backend tests)

## Why workflows are at `.github/workflows/`
GitHub Actions automatically discovers workflow files placed directly in `.github/workflows/`. Feature workflow files are therefore created at that level. Feature scripts and manifests live inside their feature folders and are invoked by the active workflow.

## Run locally
From repository root:
```bash
bash .github/scripts/validate-feature-manifests.sh
bash .github/scripts/run-all-feature-checks.sh
```
Full frontend suite:
```bash
cd frontend && npm ci && npm run lint && npm test && npm run build
```
Full backend suite:
```bash
cd backend && mvn --batch-mode clean test
```

## Coverage limitation
The uploaded repository contains 11 frontend Vitest files and one backend Spring context-load test. This package runs the tests that exist and clearly identifies features without dedicated tests. Source manifests are not functional tests. Feature-level backend controller/service/API tests must be added as actual test code to increase coverage.

## Deployment safety
Existing deployment workflows and scripts are preserved. The new test workflows do not deploy to EC2, SSH into production, or restart production services.
