CREATE TABLE IF NOT EXISTS hr_service.crm_staff_attendance (
    staff_id BIGINT NOT NULL REFERENCES hr_service.crm_staff(id) ON DELETE RESTRICT,
    attendance_date DATE NOT NULL,
    status VARCHAR(10) NOT NULL CHECK (status IN ('PRESENT', 'ABSENT', 'LEAVE', 'LATE')),
    PRIMARY KEY (staff_id, attendance_date)
);

CREATE TABLE IF NOT EXISTS hr_service.crm_private_files (
    id UUID PRIMARY KEY,
    owner_name VARCHAR(100) NOT NULL,
    file_kind VARCHAR(20) NOT NULL,
    object_key VARCHAR(255) NOT NULL,
    inline_preview BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS hr_service.crm_staff_payslips (
    id UUID PRIMARY KEY,
    staff_id BIGINT NOT NULL REFERENCES hr_service.crm_staff(id),
    month VARCHAR(7) NOT NULL,
    revision INTEGER NOT NULL CHECK (revision > 0),
    snapshot JSONB NOT NULL,
    correction_reason TEXT NOT NULL,
    created_by VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    UNIQUE (staff_id, month, revision)
);
