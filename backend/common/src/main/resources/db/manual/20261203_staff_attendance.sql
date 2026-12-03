CREATE TABLE IF NOT EXISTS crm_staff_attendance (
    staff_id BIGINT NOT NULL REFERENCES crm_staff(id) ON DELETE RESTRICT,
    attendance_date DATE NOT NULL,
    status VARCHAR(10) NOT NULL CHECK (status IN ('PRESENT', 'ABSENT', 'LEAVE', 'LATE')),
    PRIMARY KEY (staff_id, attendance_date)
);
