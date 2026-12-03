# Full CRM delivery plan

Work is being completed in small, reviewable phases on `master`. A module is only marked complete after its frontend uses the authenticated API, persistent backend operations are in place, and the relevant tests/build pass.

## Phase 1 — Core records and safe data integrity
- [x] Student and parent backend CRUD endpoints exist.
- [x] Student create/update validates the linked parent and returns parent contact details.
- [x] Class attendance uses the authenticated API and backend persistence.
- [x] Parent frontend data store uses authenticated API calls.
- [x] Prevent deleting a parent while student records reference it.
- [x] Student creation saves parent details and the student in one transaction, or links an existing parent without modifying shared contact details.
- [x] Student gender, admission number, guardian relationship, and notes are persisted. Apply `backend/src/main/resources/db/manual/20261203_student_profile_fields.sql` before deploying the corresponding backend.
- [ ] Complete backend/frontend automated integration tests for parent/student/attendance flows.

## Phase 2 — Fees, payments, and daycare billing
- [ ] Persist school fee structures, fee assignments, partial payments, discounts, balances, and receipts.
- [ ] Persist daycare visits/rates and reconcile billed amounts and payments.
- [ ] Persist activity payments and configurable revenue-share percentages.

## Phase 3 — Admissions, follow-ups, and communications
- [ ] Connect enquiry stages, sources, notes, and follow-up dates to backend CRUD.
- [ ] Persist message templates and generated-message history; WhatsApp API remains a future integration.

## Phase 4 — Staff, payroll, calendar, and expenses
- [ ] Connect staff, attendance, leave, salary adjustments/payments, expenses, receipts, and calendar events to the backend.
- [ ] Deploy the extended calendar API. Its additive schema migration has been applied to production. The user chose to switch without migrating existing Supabase events; those events will not appear in the backend calendar.
- [ ] Deploy and verify the locally implemented Spring/S3 integrations for student documents, expense attachments, staff files, and payslips. The frontend Supabase dependency has been removed locally; no old Supabase data or files have been migrated.
- [ ] Deploy and test authenticated upload and preview workflows. An encrypted production snapshot was restored to a private temporary database and the three additive migrations in `backend/src/main/resources/db/manual/` were verified there, then applied to production. The EC2 role's S3 upload and signed download were verified and `AWS_S3_BUCKET` and `AWS_REGION` were added to the backend service environment; they take effect after restart. Replaced and unreferenced objects remain in S3 and need an approved retention/cleanup process.
- [ ] Complete and verify salary-payment persistence separately; payslip history is not a payment ledger.

## Phase 5 — Dashboard, reports, and access controls
- [ ] Replace dashboard/sample metrics and reports with date-filtered backend aggregates.
- [ ] Enforce role permissions server-side for every protected action, and review public registration policy.

## Phase 6 — Production readiness and future architecture
- [ ] Add database migrations, tenant/branch scoping, audit history, secure document storage, and deployment verification.
- [ ] Add automated tests, mobile workflow checks, and operational documentation.
- [x] Deploy the Lambda/CloudWatch health monitoring stack in `infrastructure/monitoring`; email alerts require a confirmed SNS subscription.
- [ ] Migrate the EC2-hosted frontend and backend to Lambda only after staging and end-to-end testing. `backend/Dockerfile.lambda` is a backend container prototype, not a deployment. The 10 MB upload workflows, database connectivity and connection limits, secrets, SSR frontend, domain/TLS, monitoring, costs, and rollback remain to be addressed before cutover.
- [ ] Keep parent portal, online payments, WhatsApp automation, PWA/mobile packaging, multi-branch, scheduled reports, and analytics as extensible follow-on capabilities.
