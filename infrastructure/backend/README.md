# Backend on AWS Lambda (Terraform)

Deploys the 8 Spring Boot services as Lambda functions behind one API Gateway HTTP API, with an RDS PostgreSQL
instance per database and Secrets Manager for credentials.

```
Client -> API Gateway (HTTP API, throttled) -> Lambda alias "live" (Java 21, arm64, SnapStart) -> RDS PostgreSQL
                                                 \-> service-to-service REST via the same API URL
```

## Build and deploy

```bash
cd backend
./mvnw package -DskipTests          # produces services/*/target/*-lambda.zip
cd ../infrastructure/backend
terraform init
terraform apply -var documents_bucket_name=<existing private S3 bucket>
```

Use a remote, encrypted backend for state in real environments.

## What it creates

| Piece | Notes |
|---|---|
| VPC, 2 private subnets, 1 NAT | NAT is needed for service-to-service calls through the API URL and for AWS APIs. About USD 35/month. |
| 5 RDS instances | `identity`, `student`, `attendance`, `finance` and `legacy` (shared by staff, engagement, file, reporting until they are split). Master passwords are generated and held by RDS in Secrets Manager, not in Terraform state. |
| JWT secret | Generated with an ephemeral resource and a write-only attribute, so it is not stored in state. |
| 8 Lambda functions | Handler `com.schoolcrm.StreamLambdaHandler::handleRequest`, published version plus `live` alias, SnapStart enabled, one IAM role per service scoped to its own DB secret and the JWT secret. file-service also gets S3 access to the documents bucket. |
| API Gateway | Routes mirror `backend/gateway/nginx.conf`. JWTs are validated in each service. Stage throttling is set from `api_throttle_*`. |
| Observability | CloudWatch log groups, API access logs, per-function error alarms to an SNS topic (`alarm_email` optional). |

## Runtime behaviour

- `SecretsManagerEnvironmentPostProcessor` (in `backend/lambda-support`) reads `DB_SECRET_ARN` and `JWT_SECRET_ARN` at start-up and sets `spring.datasource.username/password` and `app.jwt.secret`. Without those variables it does nothing, so containers are unchanged.
- Hikari is limited to 2 connections per execution environment with no idle minimum. Set `reserved_concurrency` to cap total connections. For higher traffic put RDS Proxy in front.
- Flyway runs during initialisation (SnapStart snapshots after it), so migrations happen when a new version is published.
- The `legacy` database has no Flyway yet: staff-service creates the schema (`DDL_AUTO=update`), so call a staff-service endpoint once before the other legacy services are used.

## Not verified

This configuration passes `terraform validate`, and a service zip was started locally through the Lambda handler against Postgres. It has not been applied to an AWS account, SnapStart restore and the Secrets Manager loader have not been exercised against AWS, and cold-start time has not been measured on Lambda.
