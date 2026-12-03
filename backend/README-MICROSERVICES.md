# Backend microservices

The backend is a multi-module Maven build. Java packages are unchanged (`com.schoolcrm.*`); code is split by module.

| Module | Owns (API prefixes) |
|---|---|
| `common` | Entities, repositories, DTOs, exceptions, `SecurityConfig`/`JwtConfig`, S3 storage, health endpoint |
| `services/auth-service` | `/api/auth`, `/api/admin` (bootstraps the admin user). Owns its own `identity` database, entities (`com.schoolcrm.identity`) and Flyway migrations (`db/identity`); Hibernate only validates. Password rules live in `PasswordPolicy`. |
| `services/student-service` | `/api/students`, `/api/parents`, `/api/daycare`, `/api/tuition` |
| `services/staff-service` | `/api/staff`, `/api/salaries` (incl. payslips, staff attendance) |
| `services/attendance-service` | `/api/attendance` |
| `services/finance-service` | `/api/fees`, `/api/fee-payments`, `/api/expenses` |
| `services/engagement-service` | `/api/enquiries`, `/api/messages`, `/api/calendar` |
| `services/reporting-service` | `/api/dashboard`, `/api/reports` |
| `services/file-service` | `/api/staff/files`, `/api/expenses/attachments` |
| `services/integration-tests` | Tests spanning several services |
| `gateway/nginx.conf` | Routes `/api/...` to the services above; the frontend is unchanged |

All services share one PostgreSQL database and the same `JWT_SECRET`, and each validates the JWT itself.
Splitting into one database per service is a later step. It needs the cross-service reads
(dashboard, reports, attendance and fees reading students) replaced by API calls or events.

## Run

```
cd backend
./mvnw clean verify
POSTGRES_PASSWORD=... JWT_SECRET=... docker compose up --build   # gateway on :8080 (GATEWAY_PORT)
```

Build a single image with `docker build -f Dockerfile.service --build-arg SERVICE=student-service .`.
