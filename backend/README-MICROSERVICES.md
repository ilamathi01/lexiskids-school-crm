# Backend microservices

The backend is a multi-module Maven build. Java packages are unchanged (`com.schoolcrm.*`); code is split by module.

| Module | Owns (API prefixes) |
|---|---|
| `common` | Entities, repositories, DTOs, exceptions, `SecurityConfig`/`JwtConfig`, S3 storage, health endpoint |
| `services/auth-service` | `/api/auth`, `/api/admin` (bootstraps the admin user). Owns its own `identity` database, entities (`com.schoolcrm.identity`) and Flyway migrations (`db/identity`); Hibernate only validates. Password rules live in `PasswordPolicy`. |
| `services/student-service` | `/api/students`, `/api/parents`, `/api/daycare`, `/api/tuition`. Owns its own `student` database, entities (`com.schoolcrm.student`) and Flyway migrations (`db/student`). Attendance, finance and reporting call it over REST (`StudentClient`); it asks attendance/finance whether a student has linked records before deleting (`LinkedRecordsClient`). |
| `services/staff-service` | `/api/staff`, `/api/salaries` (incl. payslips, staff attendance) |
| `services/attendance-service` | `/api/attendance` Owns its own `attendance` database, entity (`com.schoolcrm.attendance`) and Flyway migrations (`db/attendance`); reporting reads it over REST (`AttendanceClient`). |
| `services/finance-service` | `/api/fees`, `/api/fee-payments`, `/api/expenses` Owns its own `finance` database, entities (`com.schoolcrm.finance`) and Flyway migrations (`db/finance`). Reporting reads aggregates from the internal `/api/finance/summary/**` endpoints via `FinanceClient` (not routed through the gateway). |
| `services/engagement-service` | `/api/enquiries`, `/api/messages`, `/api/calendar` |
| `services/reporting-service` | `/api/dashboard`, `/api/reports` |
| `services/file-service` | `/api/staff/files`, `/api/expenses/attachments` |
| `services/integration-tests` | Tests spanning several services |
| `gateway/nginx.conf` | Routes `/api/...` to the services above; the frontend is unchanged |

Every service except reporting owns its own database (identity, student, attendance, finance, staff, engagement, files), migrated with Flyway; reporting has no database and aggregates the others over REST (staff and engagement expose `/api/staff/count`, `/api/enquiries/count` and `/api/salaries/report`). All services share JWT_SECRET and validate the JWT themselves; service-to-service calls forward the caller's bearer token.

Known limitation: student deletion can no longer lock attendance/fee writes across services, so a record created concurrently with a delete is not blocked until events/outbox replace these REST checks. Student reads fail with 503 when student-service is unreachable.

## Run

```
cd backend
./mvnw clean verify
POSTGRES_PASSWORD=... JWT_SECRET=... docker compose up --build   # gateway on :8080 (GATEWAY_PORT)
```

Build a single image with `docker build -f Dockerfile.service --build-arg SERVICE=student-service .`.

## AWS Lambda

Every service module has a `StreamLambdaHandler` (aws-serverless-java-container, API Gateway HTTP API payload 2.0) and `./mvnw package` also produces `target/<service>-<version>-lambda.zip` (classes plus `lib/`, embedded Tomcat excluded; see `lambda-assembly.xml`). `lambda-support` loads the DB and JWT secrets from Secrets Manager when `DB_SECRET_ARN`/`JWT_SECRET_ARN` are set. Deployment is in `infrastructure/backend` (see its README). In Lambda the `/api/finance/summary/**` endpoints are reachable through API Gateway (services call each other via the API URL), but still require a valid JWT and the same role rules.