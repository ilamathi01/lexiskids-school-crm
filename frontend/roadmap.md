<<<<<<< HEAD
# Daycare rates and Add Payment
<!-- Saved daycare rates and automatic amount calculation. -->
- [x] Add committed rate settings, dynamic payment calculations and partial receipts without redesigning the page.
- [x] Verify saved rates, all billing methods, duplicate protection and signed-in desktop/mobile payment flow; all 74 tests pass.
# Editable student profiles and private documents
- [x] Add pre-filled editing without changing IDs or existing saved information.
- [x] Save profiles and individual document metadata permanently with private uploads, previews and confirmed replacement.
- [x] Verify editing, image/PDF upload, replacement, refresh, fresh signed-in access and mobile layout; all 62 tests pass.
# Dynamic Calendar
- [x] Fetch events by selected month/year, update headings and empty states, and use a shared responsive three-column event grid.
- [x] Test month navigation, saved-event persistence, category filtering and desktop/tablet/mobile layout.
- [x] Replace static events with authenticated, permanently saved Calendar events.
- [x] Add device-date defaults, Today, interactive dates, filters, multi-day events and event details.
- [x] Verify saving, refresh, filters and desktop/mobile behavior with tests and signed-in checks.
# Staff profile editing and payslips
- [x] Editable profiles (photo, documents, salary, bank) saved to backend; finance-only salary access.
- [x] Generate, save, download and print payslips with history and duplicate-safe corrections.
# Expense bill attachments
- [x] Store uploaded bills in private backend storage with owner-scoped access policies.
- [x] Persist expense records locally so bill references survive refresh and re-login.
- [x] Make the paperclip open a preview modal with download, close and error handling.
- [x] Verify upload, save, refresh, preview and download in the signed-in preview.
# Layout update
# Separate attendance reports
- [x] Keep Class Attendance reports unchanged and show a dedicated Daycare Monthly Report only in Daycare.
- [x] Verify daycare-only month/year summaries, hours, sessions and linked fees without altering saved records.
# Automatic daycare attendance-to-fees integration
- [x] Connect the active daycare screen to saved student and daycare records.
- [x] Automatically reconcile duplicate-safe hourly, daily and monthly charges, edits and immutable payments.
- [x] Add partial collections, receipts and student outstanding balances in existing Fees; synchronize Dashboard and Reports.
- [x] Verify calculations, persistence, paid adjustments and the signed-in acceptance flow.
# Attendance register and linked daycare billing
- [x] Restore the previous Attendance page only (restored from history).
- Five-class register redesign was superseded by the requested Attendance rollback; no further register redesign is planned.
- [x] Add validated daycare visits, shared rate settings and duplicate-safe linked billing/payment records.
- [x] Connect Fees, Dashboard and period Reports without changing existing receipts or mock records.
- [x] Test attendance rules, billing calculations, persistence and signed-in desktop/mobile flows.
# Login update
- [x] Remove Google sign-in and improve existing email/password form.
- [x] Add explicitly enabled localhost-only demo, isolated from live authentication.
- [x] Verify invalid/valid login, refresh, logout, route protection, and mobile layout.
# Branding and logout
- [x] Update brand and add both logout controls.
- [x] Add real login and profile storage with protected navigation.
- [x] Verify signed-in logout, Back, and direct-link behavior.
=======
# CRM Integration Roadmap
>>>>>>> origin/fix-public-role-registration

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
