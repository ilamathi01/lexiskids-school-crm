# LexisKids School CRM — Microservices Architecture

Multi-module Maven decomposition of the Spring Boot backend under `microservices/`, preserving all `/api/**` REST contracts through Spring Cloud Gateway.

## Module Layout

| Module | Port | Schema | Responsibility |
| --- | --- | --- | --- |
| `common-core` | — | — | Shared JWT validation, security filter support, exception handling, Jackson `JavaTimeModule`, S3 storage helpers, and bearer-forwarding `RestClient` utilities |
| `api-gateway` | `8080` | — | Spring Cloud Gateway (WebFlux) routing `/api/**` paths to the 4 domain services with centralized CORS |
| `auth-service` | `8081` | `auth_service` | Authentication, HS256 JWT issuance, password reset OTP, user accounts, and admin approval (`User`, `PasswordResetOtp`, `AuditLog`) |
| `academic-service` | `8082` | `academic_service` | Students, parents, attendance, enquiries & follow-ups, parent messages, calendar events, and student S3 documents |
| `finance-service` | `8083` | `finance_service` | Fee structures, fee receipts, legacy fee payments, daycare & extra-curricular service payments, tuition programs, and expenses + attachments |
| `hr-reporting-service` | `8084` | `hr_service` | Staff directory, staff attendance, salaries & payslips, private staff files, cross-service dashboard metrics, report aggregation, and SSE live report events |

## Cross-Service Communication

- **Gateway Routing**: `api-gateway` routes all `/api/**` requests transparently to downstream services and forwards the `Authorization` bearer token.
- **Student Validation & Deletion Guard**:
  - `finance-service` validates student existence via `AcademicClient` → `GET /internal/academic/students/{id}/exists`.
  - `academic-service` checks linked finance records before deleting a student via `FinanceClient` → `GET /internal/finance/students/{id}/in-use`.
- **Dashboard & Reports Aggregation**:
  - `hr-reporting-service` aggregates metrics and report views across `hr_service` (local `Staff`/`Salary` repositories), `academic-service` (`/internal/academic/**`), and `finance-service` (`/internal/finance/**`).
- **Live Report Updates (SSE)**:
  - `academic-service` and `finance-service` notify `hr-reporting-service` via `POST /internal/reports/events/publish`, which broadcasts `reports-updated` SSE events to connected clients on `GET /api/reports/events`.

## Running Tests & Packaging Locally

```bash
mvn -f microservices/pom.xml -B clean test
mvn -f microservices/pom.xml -B package
```

## Running with Docker Compose

1. Create `microservices/.env` from `microservices/.env.example` and set `DB_PASSWORD` and a Base64 256-bit `JWT_SECRET` (`openssl rand -base64 32`).
2. Start PostgreSQL and all 5 services:

```bash
cd microservices
docker compose up --build
```

All frontend `/api/**` calls can target the API Gateway at `http://localhost:8080`.
