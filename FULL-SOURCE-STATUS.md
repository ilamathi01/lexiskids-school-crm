# LexisKids School CRM — Full Source Snapshot

This archive contains the full source tree supplied in the conversation, with a project-level
status note added. It is not represented as a completed production implementation.

## Included
- React / TypeScript frontend and its tests
- Java 21 / Spring Boot Maven multi-module backend
- Existing service modules and Lambda handler source
- Terraform and GitHub Actions configuration
- Existing database migrations, scripts, and project documentation

## Verification status
The source snapshot was inspected structurally. A Maven validation attempt was blocked because
the Maven wrapper could not download Maven from Maven Central in this environment. Frontend
dependencies were not installed, so frontend lint, tests, and build were not run. No AWS account,
production database, deployed API, or live GitHub Actions environment was accessed.

Therefore, files and configuration in this archive must not be interpreted as proof that each
service is independently deployable or that production infrastructure is operational.

## Architecture decisions to resolve
The supplied architecture proposal says "12 independent services" in its summary but enumerates
14 service boundaries. It also refers to a Document Service route while the list separately
contains an existing file-service capability. Resolve these decisions before splitting modules.

## Safety / migration notes
- Preserve existing users, password hashes, public registration behavior, and API compatibility.
- Never allow public registration to self-assign privileged Admin/Owner roles.
- Do not reset or drop production databases during migration.
- Keep financial writes transactional and idempotent; use reliable event publication for
  downstream asynchronous work.
- Keep test fixtures isolated from production data.
- Do not deploy Terraform changes without reviewing the plan, cost, IAM permissions, and
  destructive actions.

## Recommended next step
Establish reproducible Maven and frontend dependency installation, then run the existing
validation/test/build commands and fix failures in small, reviewable changes.
