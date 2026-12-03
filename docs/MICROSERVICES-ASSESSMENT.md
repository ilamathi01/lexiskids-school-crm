# LexisKids CRM – Phase 1 (audit) and Phase 2 (design)

Status legend: **Verified** = checked in this repo or by running it; **Not implemented** = absent today.

## 1. Architecture audit (Verified)

| Area | Finding |
|---|---|
| Backend | Spring Boot 4.1.1 / Java 21, PostgreSQL, JWT resource server. Originally one deployable; now split into 8 service modules behind an nginx gateway (branch `microservices-split`). |
| Data | 18 tables (`CRM_*`, `PASSWORD_RESET_OTP`), one shared database. JPA entities have no relationships, only IDs, so there are no cross-table JPA joins to untangle. |
| Shared code | All entities, repositories and DTOs live in one `common` module that every service depends on. **This violates "do not share JPA entities" and "service-owned database".** |
| Cross-domain reads | Dashboard and Report read fees, expenses, salary, attendance, students and staff. Attendance and Fee read `Student`. `StaffService` reads `Salary` and `TeacherClass`. |
| Auth | HMAC JWT. Roles ADMIN/TEACHER/OFFICE are enforced in `SecurityConfig` URL rules. Public registration is hard-coded to `TEACHER` (compliant). Password rule today is only min 8 and max-bytes. Weak-password list, strength indicator and exact messages are not implemented. |
| Schema management | `ddl-auto` plus manual SQL files in `db/manual`. No Flyway/Liquibase. |
| Missing tooling | No Kafka, outbox, OpenAPI, Resilience4j, Sentry, Prometheus, rate limiting, pagination. |
| Money | No float/double fields in entities (grep). Idempotency and audit history for payments not verified. |
| Local Demo | Frontend `auth-session.ts` still lists a `demo_parents` key and a `DEMO` role test. Needs a dedicated removal pass. No demo auth in the backend (only a stale comment). |
| Tests | 15 backend test classes. Many Postgres tests are env-gated and skip in plain `mvn verify`. 30 frontend test files. |
| CI/CD | One monolithic pipeline; deploys a single jar to EC2 via systemd. Needs rework for multiple services. |
| Infra | Terraform exists only for S3 and monitoring. State/plan files exist locally (untracked). No Lambda/API Gateway/RDS/MSK definitions. |

## 2. Gap vs. target (honest status)

| Requirement | Status |
|---|---|
| Independent Maven build per service | Partial: modules build together; no per-service parent-free build |
| Service-owned DB | **Not implemented** (shared DB) |
| No shared entities | **Not implemented** (`common`) |
| Flyway, OpenAPI, pagination, rate limit | **Not implemented** |
| Kafka + outbox + DLQ | **Not implemented** |
| API Gateway (AWS), Lambda, Terraform for them | **Not implemented** (nginx locally only) |
| Password rules and strength meter | Partial |
| Local Demo removal | Partial |
| Monitoring (CloudWatch/Sentry/Grafana) | Only a health probe |

## 3. Target service boundaries (proposed)

Keep it to what the data and code justify. Merge where the spec allows.

| Service | Owns tables | Notes |
|---|---|---|
| identity | `CRM_AUTH_USERS`, `CRM_OTP_VERIFICATIONS`, `PASSWORD_RESET_OTP` | issues JWTs; others only validate |
| student | `crm_students`, `CRM_PARENTS`, `CRM_CLASSES`, student documents | source of truth for student IDs |
| admission | `CRM_ENQUIRIES` | emits `StudentAdmitted` |
| fee | `CRM_FEE`, `CRM_FEE_STRUCTURES`, `CRM_FEE_PAYMENTS` | money; idempotency keys + audit |
| daycare + activity (merge first) | `CRM_DAYCARE_PACKAGES`, `CRM_TUITION_PROGRAMS` | split later if revenue-sharing grows |
| attendance | `CRM_ATTENDANCE`, staff attendance | student and staff attendance |
| expense | `CRM_EXPENSES`, attachments | |
| staff | `CRM_STAFF`, `CRM_SALARY`, teacher-class assignments, payslips | |
| communication | `CRM_MESSAGE_TEMPLATES` | consumes events |
| calendar | `CRM_CALENDAR_EVENT` | |
| reporting | none (read models) | built from events or service APIs, never other DBs |

Cross-service data needs: Student name lookups for fee/attendance/reports become either (a) a REST call to student-service or (b) a local read model populated by `StudentRegistered/Updated` events.

## 4. Migration strategy (strangler, per service)

1. Add Flyway baseline per service schema; schema-per-service in the existing RDS instance first (cheapest), separate DBs later if needed.
2. Move one service at a time: copy its entities into the service (own package), switch to its schema, remove from `common`. Order: identity, student, fee, then the rest.
3. Replace cross-domain reads with API calls or events. Reporting last.
4. Introduce Kafka (outbox) only where async is meaningful: `FeePaymentCompleted`, `StudentRegistered`, `AttendanceMarked`, `NotificationRequested`.
5. Terraform: API Gateway + Lambda for low-traffic request/response services; ECS/Fargate for Kafka consumers. No production traffic before staging passes.
6. Existing accounts and password hashes are never rewritten.

## 5. Risks / blockers

- Splitting the data of a live system needs a data-migration plan and backups before step 1.
- AWS resources, MSK cost and credentials/OIDC role are not available to me from this machine.
- The EC2 deploy workflow must be reworked before merging `microservices-split` to master.
