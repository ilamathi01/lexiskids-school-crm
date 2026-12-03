-- Apply before deploying the Spring/S3 staff, expense and payslip integration.
CREATE TABLE IF NOT EXISTS crm_private_files (
    id UUID PRIMARY KEY,
    owner_name VARCHAR(100) NOT NULL,
    file_kind VARCHAR(20) NOT NULL,
    object_key VARCHAR(255) NOT NULL,
    inline_preview BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);
ALTER TABLE crm_staff ADD COLUMN IF NOT EXISTS photo_path VARCHAR(255);
ALTER TABLE crm_staff ADD COLUMN IF NOT EXISTS documents_json TEXT;
ALTER TABLE crm_staff ADD COLUMN IF NOT EXISTS ui_gender VARCHAR(255);
ALTER TABLE crm_staff ADD COLUMN IF NOT EXISTS ui_qualification VARCHAR(255);
ALTER TABLE crm_staff ADD COLUMN IF NOT EXISTS ui_allowances NUMERIC(12,2);
ALTER TABLE crm_staff ADD COLUMN IF NOT EXISTS ui_bonus NUMERIC(12,2);
ALTER TABLE crm_staff ADD COLUMN IF NOT EXISTS ui_advance NUMERIC(12,2);
ALTER TABLE crm_staff ADD COLUMN IF NOT EXISTS ui_leave_deduction NUMERIC(12,2);
ALTER TABLE crm_staff ADD COLUMN IF NOT EXISTS ui_other_deduction NUMERIC(12,2);
ALTER TABLE crm_staff ADD COLUMN IF NOT EXISTS ui_bank_name VARCHAR(255);
ALTER TABLE crm_staff ADD COLUMN IF NOT EXISTS ui_bank_account VARCHAR(255);
ALTER TABLE crm_staff ADD COLUMN IF NOT EXISTS ui_ifsc VARCHAR(255);
ALTER TABLE crm_staff ADD COLUMN IF NOT EXISTS ui_notes VARCHAR(1000);
ALTER TABLE crm_expenses ADD COLUMN IF NOT EXISTS bill_name VARCHAR(255);

CREATE TABLE IF NOT EXISTS crm_staff_payslips (
    id UUID PRIMARY KEY,
    staff_id BIGINT NOT NULL REFERENCES crm_staff(id),
    month VARCHAR(7) NOT NULL,
    revision INTEGER NOT NULL CHECK (revision > 0),
    snapshot JSONB NOT NULL,
    correction_reason TEXT NOT NULL,
    created_by VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    UNIQUE (staff_id, month, revision)
);
