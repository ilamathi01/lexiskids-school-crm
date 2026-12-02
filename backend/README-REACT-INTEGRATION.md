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

## Local Demo configuration
Local development exposes the Local Demo checkbox automatically and uses browser-local sample data. The live checkbox is exposed only when the backend reports demo mode enabled through `GET /api/auth/demo-status`.

To enable Local Demo on a deployed backend, configure these dedicated service environment variables:
- `DEMO_ENABLED=true`
- `DEMO_USERNAME` — a demo-only username
- `DEMO_PASSWORD` — a unique demo-only password

On the current EC2 deployment, the backend service reads `/etc/lexiskids/backend.env`. Add the variables there, keep the file restricted to the service administrator, then restart `lexiskids-backend.service` once. The frontend queries `/api/auth/demo-status`, so the live checkbox appears only after the backend confirms demo mode is enabled.

Store the credentials only in that protected environment file or a secret manager, never in the frontend or repository. Do not reuse `ADMIN_USERNAME` or `ADMIN_PASSWORD`. If the flag is true but dedicated credentials are missing, the backend logs a warning and keeps Local Demo disabled without preventing normal service startup. The demo login issues only the `DEMO` role; backend business APIs require an authorized staff role, while demo records remain in browser-local storage.

## Build status
I inspected the source and corrected the API shape/configuration issues listed above. A Maven build could not be completed in this environment because the Maven wrapper could not download Maven from Maven Central. Run `mvnw.cmd -DskipTests package` on your Windows machine with internet access to validate compilation, then fix any remaining compiler errors before deployment.
