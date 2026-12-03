# Lexis Kids backend — React integration corrections

## What was corrected in this package
- Enquiry JSON uses the React screen's property names (`parent`, `child`, `dob`, `whatsapp`, `expectedJoining`, `nextFollowUp`) while retaining the existing Oracle column mappings.
- Added `followUpDone` persistence and endpoints for due follow-ups and marking a follow-up complete.
- Removed the controller's incorrect single-origin CORS annotation; the central Spring Security CORS configuration now applies.
- Moved database password configuration to `DB_PASSWORD` instead of keeping a database password in the properties file.
- Added a React API helper in `frontend-integration/api.ts`.

## Important limitations
The supplied React source contains mock data and local `useState` state. It does not call this backend automatically. The helper is a starting point; each UI screen must be connected to its API. This package does not claim that all UI features are already integrated.

## Local configuration
Set environment variables before starting Spring Boot:
- `DB_PASSWORD` — password for the local `SCHOOL_CRM` Oracle user
- `JWT_SECRET` — Base64-encoded random secret containing at least 32 bytes
- `ADMIN_USERNAME` and `ADMIN_PASSWORD` — initial admin credentials

Keep these values private. Do not commit them to Git or put database credentials in React's `VITE_` environment variables.

React/Vite should run on a local origin such as `http://localhost:5173`; backend runs on `http://localhost:8080`. The backend security configuration requires a JWT for protected endpoints; use `/api/auth/login` first.

## Student deletion
Only administrators can delete a student. Deletion is blocked when attendance,
fee, payment, fee-structure, or document records are linked, and the parent
record is retained. Administrators can instead mark a student as Left, retaining
the student and all associated records while removing them from active lists.
They remain available through the Left filter and can be restored by editing
their status. The student documents database migration must be applied before
using the delete endpoint.

## Attendance
Staff attendance is stored by staff member and date for administrators; it does
not automatically update payroll deductions or the staff profile totals. Apply
`db/manual/20261203_staff_attendance.sql` before deploying this functionality.
The previous staff attendance screen did not persist its marks.

## Build status
I inspected the source and corrected the API shape/configuration issues listed above. A Maven build could not be completed in this environment because the Maven wrapper could not download Maven from Maven Central. Run `mvnw.cmd -DskipTests package` on your Windows machine with internet access to validate compilation, then fix any remaining compiler errors before deployment.

# Lambda backend image (prototype)

`Dockerfile.lambda` packages the Spring backend with the AWS Lambda Web Adapter.
Build the executable JAR first, then build the image from the backend directory:

```sh
./mvnw -DskipTests package
docker build --platform linux/amd64 -f Dockerfile.lambda -t school-crm-lambda .
```

This image is not a complete Lambda deployment. A local Lambda Runtime Interface
Emulator test covered the health endpoint, authorization, and student create/read
against isolated PostgreSQL. AWS Lambda and production traffic have not been
tested. Do not cut over until the 10 MB upload flows, database
networking and concurrency, secrets, frontend hosting, domain/TLS, monitoring,
and rollback are implemented and verified.
