# CRM Integration Roadmap

This project is being integrated incrementally. Existing module screens and role-based public staff registration (ADMIN, TEACHER, OFFICE) are retained; CRM API routes remain protected by JWT authorization.

## Completed integration slice

- Class attendance can be submitted as a single backend register request at `POST /api/attendance/class-register`.
- Register saves are transactional, validate every student and mark, restrict marks to Present/Absent/Leave/Late, and update existing student/date/class entries instead of creating duplicates on repeated saves.
- Attendance records now persist their class name for class-wise queries and reporting.

## Remaining integration work

- Wire the frontend attendance register and reports to the authenticated API rather than browser-only attendance storage.
- Finish daycare check-in/out to billing reconciliation and receipts.
- Replace remaining browser-local/sample records in other modules with authenticated backend CRUD and reports.
- Add database migrations, tenant/branch ownership, audit history, upload storage, and deployment verification before production use.

Do not change public registration for the three staff roles as part of these tasks.
