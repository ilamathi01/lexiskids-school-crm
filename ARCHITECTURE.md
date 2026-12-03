# LexisKids School CRM - Microservices Architecture

## Executive Summary

Current State: Monolithic Spring Boot application with 29 services, 20 repositories, 19 entities, 24 controllers.

Target State: Production-ready microservices architecture with 12 independent services, event-driven communication, and serverless deployment on AWS Lambda.

---

## 1. Current Monolithic Architecture Analysis

### Existing Modules (By Service Category)

**Identity & Access (3)**
- AuthService, PasswordResetService, RegistrationService
- Controllers: AuthController, PasswordResetController, RegistrationController
- Entities: AuthUser, OtpVerification, PasswordResetOtp

**Student Lifecycle (2)**
- StudentService, StudentDocumentService  
- Controllers: StudentController, StudentDocumentController
- Entities: Student, related to Parent, Attendance, Fee

**Admissions (1)**
- EnquiryService
- Controller: EnquiryController
- Entity: Enquiry

**Financial (3)**
- FeeService, FeePaymentService, SalaryService, PayslipService
- Controllers: FeeController, FeePaymentController, SalaryController, PayslipController
- Entities: Fee, FeePayment, FeeStructure, Salary

**Staff Management (2)**
- StaffService, StaffAttendanceService
- Controllers: StaffController, StaffAttendanceController
- Entities: Staff, Attendance (staff), Salary

**Attendance (1)**
- AttendanceService
- Controller: AttendanceController
- Entity: Attendance

**Daycare (1)**
- DaycarePackageService
- Controller: DaycarePackageController
- Entity: DaycarePackage

**Activities & Teaching (2)**
- TuitionProgramService, TeacherClassService
- Controllers: TuitionController, (TeacherClass internal)
- Entities: TuitionProgram, TeacherClass, SchoolClass

**Calendar & Events (1)**
- CalendarService
- Controller: CalendarController
- Entity: CalendarEvent

**Expenses (1)**
- ExpenseService
- Controller: ExpenseController
- Entity: Expense

**Communication (2)**
- MessageService, EmailService
- Controller: MessageController
- Entity: MessageTemplate

**Reporting & Analytics (2)**
- ReportService, DashboardService
- Controllers: ReportController, DashboardController
- Read-only aggregation across all services

**Infrastructure (3)**
- ParentService, PrivateFileService, AdminApprovalController
- S3DocumentStorage for file management

### Database Coupling Issues

- **Student** references: Parent (denormalized), Attendance, Fee, Activities, Documents, Daycare status
- **Fee** depends on: Student, FeeStructure, FeePayment
- **Salary** depends on: Staff, Payslip calculations
- **Attendance** depends on: Student, Staff, Class information
- **Parent** contains: Parent details, emergency contacts, linked to multiple students

---

## 2. Proposed Microservices Boundaries (DDD-Based)

### MS-1: Identity Service
**Domain**: User authentication and authorization
- Authentication (login, JWT validation)
- Registration and email verification
- Password reset
- Role management
- **Owns**: AuthUser, OtpVerification, PasswordResetOtp tables
- **API**: /api/auth, /api/register, /api/password-reset
- **Kafka Events**: UserRegistered, PasswordReset

### MS-2: Student Service
**Domain**: Student core profile and lifecycle
- Student CRUD
- Student status management (Active, Left, etc.)
- Student emergency contacts
- Student basic information
- **Owns**: Student table, StudentStatus table
- **API**: /api/students, /api/students/{id}, /api/students/search
- **Kafka Events**: StudentCreated, StudentUpdated, StudentStatusChanged

### MS-3: Parent Service  
**Domain**: Parent/guardian information
- Parent CRUD
- Parent contact details
- Multi-parent relationships
- **Owns**: Parent table
- **API**: /api/parents, /api/parents/{id}
- **Kafka Events**: ParentCreated, ParentUpdated

### MS-4: Admission Service
**Domain**: Admission pipeline and workflow
- Enquiries
- Admission pipeline tracking
- Trial classes
- Follow-ups
- **Owns**: Enquiry, AdmissionWorkflow tables
- **API**: /api/admissions/enquiries, /api/admissions/pipeline
- **Kafka Events**: EnquiryCreated, EnquiryConverted, AdmissionCompleted

### MS-5: Fee Service
**Domain**: Fee structure, billing, and payments
- Fee definition and structure
- Fee calculation
- Payment processing coordination
- Invoice generation
- Outstanding balance tracking
- **Owns**: Fee, FeeStructure, FeePayment tables
- **API**: /api/fees, /api/payments, /api/invoices
- **Kafka Events**: FeeCreated, PaymentProcessed, InvoiceGenerated

### MS-6: Daycare Service
**Domain**: Daycare check-in/out and billing
- Check-in/check-out
- Duration tracking
- Daycare billing
- Snacks and additional charges
- **Owns**: DaycarePackage, DaycareAttendance, DaycareBilling tables
- **API**: /api/daycare/checkin, /api/daycare/checkout
- **Kafka Events**: DaycareCheckedIn, DaycareCheckedOut, DaycareBilled

### MS-7: Activity Service
**Domain**: Extra-curricular activities and enrollment
- Activity CRUD
- Student enrollment
- Activity payments
- Teacher revenue sharing
- **Owns**: Activity, ActivityEnrollment, ActivityPayment tables
- **API**: /api/activities, /api/activities/{id}/enroll
- **Kafka Events**: ActivityEnrolled, ActivityCompleted

### MS-8: Attendance Service
**Domain**: Student attendance marking and tracking
- Attendance marking
- Attendance reports
- Leave tracking
- Attendance analytics
- **Owns**: StudentAttendance table
- **API**: /api/attendance/students, /api/attendance/reports
- **Kafka Events**: AttendanceMarked, LeaveApproved

### MS-9: Staff Service
**Domain**: Staff profiles and management
- Staff CRUD
- Staff roles and permissions
- Staff status (Active, Left, etc.)
- **Owns**: Staff table
- **API**: /api/staff, /api/staff/{id}
- **Kafka Events**: StaffCreated, StaffUpdated, StaffLeft

### MS-10: Payroll Service
**Domain**: Staff salary, advances, and payslips
- Salary definition
- Payslip generation
- Advance processing
- Deductions
- **Owns**: Salary, Payslip, Advance, Deduction tables
- **API**: /api/payroll/salaries, /api/payroll/payslips
- **Kafka Events**: PayslipGenerated, SalaryProcessed

### MS-11: Staff Attendance Service
**Domain**: Staff attendance and leave management
- Staff attendance marking
- Leave requests
- Attendance reports
- **Owns**: StaffAttendance table
- **API**: /api/staff-attendance, /api/staff-attendance/reports
- **Kafka Events**: StaffAttendanceMarked

### MS-12: Calendar & Communications Service
**Domain**: School calendar, events, and notifications
- Calendar events (holidays, PTM, workshops)
- Message templates
- Notification dispatch
- Reminders (fees, birthdays, events)
- **Owns**: CalendarEvent, MessageTemplate, Notification tables
- **API**: /api/calendar, /api/notifications
- **Kafka Events**: EventCreated, NotificationSent

### MS-13: Expense Service
**Domain**: Expense tracking and reporting
- Expense categories
- Expense records
- Vendor management
- **Owns**: Expense table
- **API**: /api/expenses
- **Kafka Events**: ExpenseRecorded

### MS-14: Reporting Service
**Domain**: Analytics and reporting
- Dashboard statistics (read-only aggregation)
- Financial reports
- Attendance reports
- Expense summaries
- Student reports
- **API**: /api/reports, /api/dashboard
- **Data**: Consumes events from all services, maintains read-only snapshot database

---

## 3. Database Ownership Matrix

| Table                  | Owner Service        | Access Pattern      | Notes                              |
|------------------------|----------------------|---------------------|------------------------------------|
| CRM_AUTH_USERS         | Identity             | Owns & Maintains    | OAuth2 principal                   |
| CRM_OTP_VERIFICATIONS  | Identity             | Owns & Maintains    | For registration & password reset  |
| PASSWORD_RESET_OTP     | Identity             | Owns & Maintains    |                                    |
| crm_students           | Student              | Owns & Maintains    | Core profile only                  |
| CRM_PARENTS            | Parent               | Owns & Maintains    |                                    |
| CRM_ENQUIRIES          | Admission            | Owns & Maintains    |                                    |
| CRM_FEE                | Fee                  | Owns & Maintains    |                                    |
| CRM_FEE_PAYMENTS       | Fee                  | Owns & Maintains    |                                    |
| CRM_FEE_STRUCTURES     | Fee                  | Owns & Maintains    |                                    |
| CRM_SALARY             | Payroll              | Owns & Maintains    |                                    |
| CRM_ATTENDANCE         | Attendance           | Owns & Maintains    |                                    |
| CRM_STAFF              | Staff                | Owns & Maintains    |                                    |
| crm_staff_attendance   | Staff Attendance     | Owns & Maintains    | From recent implementation        |
| CRM_DAYCARE_PACKAGES   | Daycare              | Owns & Maintains    |                                    |
| CRM_TUITION_PROGRAMS   | Activity             | Owns & Maintains    |                                    |
| CRM_CLASSES            | Activity             | Owns & Maintains    |                                    |
| CRM_EXPENSES           | Expense              | Owns & Maintains    |                                    |
| CRM_CALENDAR_EVENT     | Calendar             | Owns & Maintains    |                                    |
| CRM_MESSAGE_TEMPLATES  | Calendar             | Owns & Maintains    |                                    |

---

## 4. Integration Patterns & Dependencies

### Critical Inter-Service Dependencies

**Fee Service depends on:**
- Student Service (StudentId, StudentName) → via API or Event

**Payroll Service depends on:**
- Staff Service (StaffId, StaffName, Salary structure) → via API or Event

**Attendance Service depends on:**
- Student Service (StudentId for validation) → via API for read

**Daycare Service depends on:**
- Student Service (StudentId, StudentName) → via API or Event

**Activity Service depends on:**
- Student Service (StudentId for enrollment) → via API or Event

**Reporting Service depends on:**
- ALL other services (read-only event consumers)

### Allowed Interaction Patterns

1. **Synchronous API calls** (when immediate response required):
   - Identity Service ← All Services (token validation)
   - Student Service → queried by Fee, Daycare, Activity services
   - Staff Service → queried by Payroll, StaffAttendance services

2. **Asynchronous Kafka Events** (for state changes):
   - StudentCreated → Fee, Daycare, Activity services listen
   - PaymentProcessed → Fee service emits, Reporting consumes
   - StaffAttendanceMarked → Payroll service listens for deductions

---

## 5. API Gateway Architecture

### Public Routes (via API Gateway)
```
/api/auth/login          → Identity Service
/api/auth/register       → Identity Service
/api/students            → Student Service (filtered by auth)
/api/parents             → Parent Service
/api/admissions          → Admission Service
/api/fees                → Fee Service
/api/payments            → Fee Service
/api/daycare             → Daycare Service
/api/activities          → Activity Service
/api/attendance          → Attendance Service
/api/staff               → Staff Service
/api/payroll             → Payroll Service
/api/staff-attendance    → Staff Attendance Service
/api/calendar            → Calendar Service
/api/expenses            → Expense Service
/api/reports             → Reporting Service
/api/dashboard           → Reporting Service
/api/documents           → Document Service (S3 delegation)
```

### Internal Routes (Service-to-Service, Private)
- Not exposed via API Gateway
- VPC internal communication only
- Uses service discovery (AWS Service Discovery)

---

## 6. Kafka Events & Topics

### Topics Architecture
```
identity.events:
  - UserRegistered
  - UserRoleChanged
  - PasswordReset

student.events:
  - StudentCreated
  - StudentUpdated
  - StudentStatusChanged (Active → Left)
  - StudentDocumentUploaded

parent.events:
  - ParentCreated
  - ParentUpdated
  - ParentContactUpdated

admission.events:
  - EnquiryCreated
  - EnquiryFollowUp
  - EnquiryConverted
  - AdmissionCompleted

fee.events:
  - FeeStructureCreated
  - FeeGenerated
  - PaymentInitiated
  - PaymentProcessed
  - PaymentFailed
  - InvoiceGenerated

daycare.events:
  - DaycareCheckedIn
  - DaycareCheckedOut
  - DaycareBilled

activity.events:
  - ActivityCreated
  - StudentEnrolled
  - ActivityPaymentProcessed

attendance.events:
  - AttendanceMarked
  - LeaveApplied
  - LeaveApproved

staff.events:
  - StaffCreated
  - StaffUpdated
  - StaffStatusChanged

payroll.events:
  - SalaryStructureUpdated
  - PayslipGenerated
  - PaymentProcessed

staff_attendance.events:
  - StaffAttendanceMarked

expense.events:
  - ExpenseRecorded
  - ExpenseApproved

calendar.events:
  - EventCreated
  - ReminderSent
```

---

## 7. Service Technical Specifications

### Technology Stack (Per Service)

| Component           | Technology        |
|---------------------|-------------------|
| Framework           | Spring Boot 4.1.1 |
| Java Version        | 21 LTS            |
| Database            | PostgreSQL 16     |
| Deployment          | AWS Lambda        |
| Messaging           | Apache Kafka      |
| API Gateway         | AWS API Gateway   |
| Auth                | JWT (HS256)       |
| Logging             | CloudWatch        |
| Monitoring          | CloudWatch Metrics|
| Distributed Tracing | X-Ray (optional)  |
| IaC                 | Terraform         |

### Database Per Service

Each service gets its own schema within shared PostgreSQL:
```
identity_service_db.auth_users
identity_service_db.otp_verifications

student_service_db.students

parent_service_db.parents

admission_service_db.enquiries

fee_service_db.fees
fee_service_db.fee_payments
fee_service_db.fee_structures

daycare_service_db.daycare_packages
daycare_service_db.daycare_attendance

activity_service_db.activities
activity_service_db.activity_enrollments

attendance_service_db.attendance

staff_service_db.staff

payroll_service_db.salaries
payroll_service_db.payslips

expense_service_db.expenses

calendar_service_db.calendar_events
calendar_service_db.message_templates

reporting_service_db.snapshots (read-only copies)
```

---

## 8. Migration Risk Assessment

### High Risk
1. **Financial Data Consistency** - Fee/Payment/Payroll must maintain accuracy
   - Mitigation: Saga pattern, transactional outbox, idempotent consumers

2. **Cross-Service Transactions** - Student deletion cascades to Fees, Attendance, etc.
   - Mitigation: Event-driven compensation, soft deletes initially

3. **Existing JWT Token Format** - Frontend sends tokens, services must validate
   - Mitigation: Keep Identity Service as token validator, all services check JWT

### Medium Risk
1. **Event Ordering** - Kafka doesn't guarantee global ordering
   - Mitigation: Partition by StudentId/StaffId for related events

2. **Service Discovery** - New services need to find each other
   - Mitigation: AWS Service Discovery, DNS

3. **Data Migration** - Moving entities from monolith to individual databases
   - Mitigation: Dual-write pattern, verification phase, rollback scripts

### Low Risk
1. **Frontend Integration** - React frontend only calls public APIs via Gateway
   - Mitigation: Gateway provides single entry point

2. **Backward Compatibility** - Public API contracts remain stable
   - Mitigation: API versioning, deprecation policy

---

## 9. Phased Implementation Plan

### Phase 0: Foundation (Week 1-2)
**Goal**: Set up infrastructure and CI/CD for microservices

**Work Items**:
1. Create Terraform modules for:
   - API Gateway
   - Lambda basic setup
   - RDS with separate schemas
   - Kafka cluster
   - CloudWatch log groups
   - IAM roles/policies

2. Create shared libraries:
   - Common DTO classes
   - JWT validation utility
   - Kafka event schemas
   - Spring Boot autoconfiguration
   - Correlation ID propagation

3. Set up CI/CD:
   - Service-level GitHub Actions workflows
   - Independent build/test/deploy pipelines
   - Artifact management

4. Create API Gateway routes (but no implementation yet)

**Acceptance Criteria**:
- Terraform plan deploys without errors
- Shared libraries published to artifact repository
- Empty Spring Boot Lambda stubs created for all services
- Gateway routes defined

---

### Phase 1: Identity & Student Services (Week 3-4)
**Goal**: Migrate core authentication and student management

**Services to Migrate**:
- Identity Service (from AuthService, PasswordResetService, RegistrationService)
- Student Service (from StudentService)
- Parent Service (from ParentService)

**Work Items**:
1. Extract Identity Service:
   - Migrate AuthUser, OtpVerification, PasswordResetOtp entities
   - Implement /api/auth/login, /api/auth/register, /api/password-reset
   - Emit UserRegistered event
   - Publish JWT token validation library for other services

2. Extract Student Service:
   - Migrate Student entity (remove parent denormalization)
   - Implement /api/students CRUD
   - Emit StudentCreated, StudentUpdated, StudentStatusChanged events
   - Consume StudentCreated to initialize default records

3. Extract Parent Service:
   - Migrate Parent entity
   - Implement /api/parents CRUD
   - Emit ParentCreated, ParentUpdated events

4. Update Frontend:
   - Point to new API Gateway routes
   - Verify login flow works

5. Data Migration:
   - Export existing data from monolith
   - Import to new service databases
   - Verify record counts

**Acceptance Criteria**:
- All 3 services deploy independently
- Login still works via API Gateway
- Student CRUD works
- Parent CRUD works
- 100% unit test coverage for services
- Contract tests for API endpoints

---

### Phase 2: Financial Services (Week 5-6)
**Goal**: Isolate fee and payroll processing

**Services to Migrate**:
- Fee Service (Fee, FeePayment, FeeStructure)
- Payroll Service (Salary, Payslip)

**Work Items**:
1. Extract Fee Service:
   - Migrate Fee, FeePayment, FeeStructure
   - Implement fee calculation
   - Implement payment processing (call Payment Gateway)
   - Emit PaymentProcessed event
   - Consume StudentCreated to initialize fees
   - **Saga Implementation**: For multi-service fee creation

2. Extract Payroll Service:
   - Migrate Salary, Payslip entities
   - Implement payslip calculation
   - Emit PayslipGenerated event
   - Consume StaffAttendanceMarked for deduction calculation

3. Payment Safety:
   - Implement idempotent payment processing
   - Implement transactional outbox for event publishing
   - Add payment duplicate detection

4. Data Migration:
   - Export fees and payments
   - Verify totals match

**Acceptance Criteria**:
- Fee creation works via event
- Payment processing is idempotent (can't double-charge)
- Payslip generation works
- Financial audit trail preserved
- 100% test coverage

---

### Phase 3: Attendance & Staff (Week 7-8)
**Goal**: Migrate attendance and staff management

**Services to Migrate**:
- Staff Service (Staff profiles)
- Staff Attendance Service (Staff attendance marking)
- Attendance Service (Student attendance)

**Work Items**:
1. Extract Staff Service:
   - Migrate Staff entity
   - Implement /api/staff CRUD
   - Emit StaffCreated, StaffUpdated events

2. Extract Staff Attendance Service:
   - Migrate StaffAttendance entity
   - Implement attendance marking
   - Emit StaffAttendanceMarked event
   - Payroll Service listens for deductions

3. Extract Attendance Service:
   - Migrate Attendance entity
   - Implement student attendance marking
   - Emit AttendanceMarked event

4. Data Migration:
   - Export all attendance records
   - Verify completeness

**Acceptance Criteria**:
- Staff CRUD works
- Attendance marking works for both staff and students
- Payroll receives deduction notifications
- Tests pass

---

### Phase 4: Auxiliary Services (Week 9-10)
**Goal**: Migrate remaining modules

**Services**:
- Admission Service (Enquiries)
- Daycare Service
- Activity Service
- Expense Service
- Calendar & Communications Service

**Characteristics**:
- Lower financial impact
- Independent workflows
- Can be migrated in parallel

**Work Items**:
1. For each service:
   - Extract entities and repositories
   - Implement CRUD APIs
   - Define events
   - Implement event consumers where needed
   - Data migration
   - Testing

**Acceptance Criteria**:
- All 5 services deploy independently
- APIs work
- Events flow correctly
- Tests pass

---

### Phase 5: Reporting Service (Week 11)
**Goal**: Implement analytics and reporting

**Work**:
1. Create Reporting Service:
   - Consume events from all services
   - Maintain read-only snapshot database
   - Implement dashboard queries
   - Implement report generation

2. Implement analytics:
   - Fee analytics
   - Attendance analytics
   - Staff analytics
   - Financial summaries

**Acceptance Criteria**:
- Dashboard works
- Reports generate accurately
- Event consumption lag < 5 seconds

---

### Phase 6: Integration Testing & Hardening (Week 12)
**Goal**: Full integration and production readiness

**Work**:
1. End-to-end testing:
   - Student registration through billing
   - Staff management through payroll
   - Attendance through reporting

2. Failure scenarios:
   - Service downtime recovery
   - Kafka consumer lag recovery
   - Database failover

3. Performance testing:
   - Lambda cold start optimization
   - API Gateway throttling
   - Kafka throughput

4. Security:
   - API Gateway authentication
   - Service-to-service authentication
   - Secrets management
   - Data encryption

5. Documentation:
   - Architecture diagrams
   - API documentation
   - Runbooks
   - Troubleshooting guides

---

## 10. Strangler Fig Migration Strategy

For smooth transition without disruption:

```
                  Frontend (React)
                        ↓
                   API Gateway
                   /           \
        New Services        Monolith
        (Microservices)     (Legacy)
```

**Steps**:

1. **API Gateway Routes**:
   - New routes → New services
   - Existing routes → Monolith (dual-write mode)

2. **Dual-Write Pattern**:
   - During Phase 1-2, monolith writes to both old DB and new service DB
   - New services read from their DB
   - Validation ensures consistency

3. **Traffic Switching**:
   - Route gradual traffic to new service (5% → 10% → 50% → 100%)
   - Monitor error rates
   - Rollback capability at each step

4. **Legacy Service Removal**:
   - After Phase 6, deprecate monolith
   - Run in shadow mode for weeks
   - Finally decommission

---

## 11. Monitoring & Observability

### Key Metrics
- API latency (p50, p95, p99)
- Error rates by service
- Kafka consumer lag
- Lambda cold start duration
- Database connection pool usage
- Payment processing failures
- Attendance discrepancies

### Alerts
- Service unavailable (>1 error per minute)
- Payment processing failures (critical)
- Kafka lag >60 seconds
- Lambda timeout >10%
- Database query slowness >5s

### Logging
- Correlation IDs across service calls
- Structured logging (JSON)
- Sensitive data redacted (passwords, PII)
- CloudWatch log groups per service
- Retention: 30 days

---

## 12. Deployment Architecture

### Terraform Structure
```
terraform/
├── modules/
│   ├── api-gateway/
│   ├── lambda-function/
│   ├── rds-instance/
│   ├── kafka-cluster/
│   ├── iam-roles/
│   ├── cloudwatch/
│   └── secrets-manager/
├── dev/
│   ├── main.tf
│   └── terraform.tfvars
├── staging/
│   ├── main.tf
│   └── terraform.tfvars
└── prod/
    ├── main.tf
    └── terraform.tfvars
```

### Service Deployment (per service)
```
service-name/
├── src/
├── pom.xml
├── Dockerfile.lambda
├── terraform/
│   ├── main.tf (Lambda + IAM)
│   └── variables.tf
├── .github/workflows/
│   └── deploy.yml (service-specific)
└── tests/
```

---

## 13. Success Criteria

✓ All 12 services independently deployable  
✓ Database isolation verified (no cross-service FKs)  
✓ Kafka events flow reliably (< 1% loss)  
✓ API Gateway routes all requests  
✓ Lambda cold start < 10 seconds  
✓ 99.9% uptime for financial services  
✓ Zero data loss during migration  
✓ Existing UI functionality preserved  
✓ All tests passing  
✓ Production ready monitoring active  

---

## Next Steps

1. **Immediate** (This Week):
   - Review and approve architecture
   - Set up Terraform repository structure
   - Create shared libraries

2. **This Sprint** (Phase 0):
   - Implement infrastructure
   - Create CI/CD pipelines
   - Define API contracts

3. **Next Sprint** (Phase 1):
   - Start Identity Service migration
   - Parallel: Begin Student Service extraction

**Investment Required**: ~12 weeks, 2-3 engineers

**Benefit**: Scalability, independent deployments, event-driven architecture, operational resilience

---

Generated: 2026-12-03  
Architect: Principal Software Architect  
Version: 1.0
