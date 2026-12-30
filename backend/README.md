# LexisKids School CRM — Backend Microservices Architecture

Multi-module Maven microservices backend under `backend/`, preserving all `/api/**` REST contracts through Spring Cloud Gateway (`:8080`).

## Module Layout

| Module | Port | Schema | Responsibility |
| --- | --- | --- | --- |
| `common-core` | — | — | Shared JWT validation, security filter support, CORS config, exception handling, Jackson `JavaTimeModule`, S3 storage helpers, pooled timeout `RestClient` factory, and `ReportEventClient` |
| `api-gateway` | `8080` | — | Spring Cloud Gateway (WebFlux) routing `/api/**` paths with response compression and CORS header deduplication |
| `auth-service` | `8081` | `auth_service` | Authentication, HS256 JWT issuance, OTP password reset, user accounts, and admin approval |
| `academic-service` | `8082` | `academic_service` | Students, parents, attendance, enquiries & follow-ups, parent messages, calendar events, and student S3 documents |
| `finance-service` | `8083` | `finance_service` | Fee structures, fee receipts, legacy fee payments, daycare & extra-curricular service payments, tuition programs, and expenses + attachments |
| `hr-reporting-service` | `8084` | `hr_service` | Staff directory, staff attendance, salaries & payslips, private staff files, cross-service dashboard metrics, report aggregation, and SSE live report events |

## Cost & Resource Efficiency

- **Single shared PostgreSQL instance** with strict schema isolation (`auth_service`, `academic_service`, `finance_service`, `hr_service`), eliminating redundant RDS database costs (~4x savings).
- **Compact HikariCP connection pools** (`max=5`, `min-idle=1` per DB service; max `20` total connections, `4` idle at rest) and Hibernate JDBC batching (`batch_size=25`, `open-in-view=false`).
- **Low-footprint JVM containers** (`UseSerialGC`, `-Xss256k`, `MaxRAMPercentage=75.0`, container memory caps `192m` gateway / `256m` domain services) fitting all 5 services + PostgreSQL comfortably within ~1.5 GB RAM.
- **Persistent HTTP keep-alive connection pooling** with bounded timeouts (`3s` connect / `10s` read; `2s/3s` for non-blocking SSE event publishing) and gzip response compression (`min-response-size: 1024`).

## Running Tests & Packaging Locally

```bash
cd backend
./mvnw -B clean verify
```

## Running with Docker Compose

1. Copy `backend/.env.example` to `backend/.env` and set `DB_PASSWORD` and a Base64 256-bit `JWT_SECRET` (`openssl rand -base64 32`).
2. Start PostgreSQL and all 5 backend microservices:

```bash
cd backend
docker compose up --build
```

All frontend `/api/**` calls target the API Gateway at `http://localhost:8080`.
