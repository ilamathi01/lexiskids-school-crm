# Full CRM delivery plan

Work is being completed in small, reviewable phases on `master`. A module is only marked complete after its frontend uses the authenticated API, persistent backend operations are in place, and the relevant tests/build pass.

## Phase 1 — Core records and safe data integrity
- [x] Student and parent backend CRUD endpoints exist.
- [x] Student create/update validates the linked parent and returns parent contact details.
- [x] Class attendance uses the authenticated API and backend persistence.
- [x] Parent frontend data store uses authenticated API calls outside isolated demo mode.
- [x] Prevent deleting a parent while student records reference it.
- [ ] Connect student form to parent CRUD/select flow and make its submit path async/API-backed.
- [ ] Add and run backend/frontend automated tests for parent/student/attendance flows.

## Phase 2 — Fees, payments, and daycare billing
- [ ] Persist school fee structures, fee assignments, partial payments, discounts, balances, and receipts.
- [ ] Persist daycare visits/rates and reconcile billed amounts and payments.
- [ ] Persist activity payments and configurable revenue-share percentages.

## Phase 3 — Admissions, follow-ups, and communications
- [ ] Connect enquiry stages, sources, notes, and follow-up dates to backend CRUD.
- [ ] Persist message templates and generated-message history; WhatsApp API remains a future integration.

## Phase 4 — Staff, payroll, calendar, and expenses
- [ ] Connect staff, attendance, leave, salary adjustments/payments, expenses, receipts, and calendar events to the backend.

## Phase 5 — Dashboard, reports, and access controls
- [ ] Replace dashboard/sample metrics and reports with date-filtered backend aggregates.
- [ ] Enforce role permissions server-side for every protected action, and review public registration policy.

## Phase 6 — Production readiness and future architecture
- [ ] Add database migrations, tenant/branch scoping, audit history, secure document storage, and deployment verification.
- [ ] Add automated tests, mobile workflow checks, and operational documentation.
- [ ] Keep parent portal, online payments, WhatsApp automation, PWA/mobile packaging, multi-branch, scheduled reports, and analytics as extensible follow-on capabilities.
