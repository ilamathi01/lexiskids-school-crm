-- LexiKids live reports + forgot-password support.
-- Run once against the target PostgreSQL database before deploying the code.
-- No demo/sample rows are inserted by this migration.

CREATE TABLE IF NOT EXISTS crm_service_payments (
    id BIGSERIAL PRIMARY KEY,
    service_type VARCHAR(32) NOT NULL,
    student_id BIGINT NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    payment_date TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    payment_method VARCHAR(40) NOT NULL,
    receipt_number VARCHAR(80) UNIQUE,
    description VARCHAR(300),
    school_share_percent NUMERIC(5,2),
    provider_share_percent NUMERIC(5,2),
    CONSTRAINT ck_crm_service_payment_type CHECK (service_type IN ('DAYCARE', 'EXTRA_CURRICULAR')),
    CONSTRAINT ck_crm_service_payment_shares CHECK (
      service_type <> 'EXTRA_CURRICULAR' OR
      (school_share_percent >= 0 AND provider_share_percent >= 0
       AND school_share_percent <= 100 AND provider_share_percent <= 100
       AND school_share_percent + provider_share_percent = 100)
    )
);
CREATE INDEX IF NOT EXISTS idx_service_payment_type_date
    ON crm_service_payments(service_type, payment_date);
CREATE INDEX IF NOT EXISTS idx_service_payment_student
    ON crm_service_payments(student_id);

CREATE TABLE IF NOT EXISTS crm_enquiry_followup_history (
    id BIGSERIAL PRIMARY KEY,
    enquiry_id BIGINT NOT NULL,
    event_type VARCHAR(24) NOT NULL,
    scheduled_date DATE,
    event_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    child_name VARCHAR(100),
    parent_name VARCHAR(150),
    phone VARCHAR(40),
    stage VARCHAR(60)
);
CREATE INDEX IF NOT EXISTS idx_enq_followup_event_date
    ON crm_enquiry_followup_history(event_at);
CREATE INDEX IF NOT EXISTS idx_enq_followup_enquiry
    ON crm_enquiry_followup_history(enquiry_id);

CREATE TABLE IF NOT EXISTS password_reset_otp (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    otp_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    requested_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    verified BOOLEAN NOT NULL DEFAULT FALSE
);

-- Upgrade an earlier OTP table created before resend cooldown support.
ALTER TABLE password_reset_otp
    ADD COLUMN IF NOT EXISTS requested_at TIMESTAMP WITHOUT TIME ZONE;
UPDATE password_reset_otp
    SET requested_at = COALESCE(requested_at, NOW())
    WHERE requested_at IS NULL;
ALTER TABLE password_reset_otp
    ALTER COLUMN requested_at SET NOT NULL;
