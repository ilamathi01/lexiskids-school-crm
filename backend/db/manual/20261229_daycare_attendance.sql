-- Daycare attendance and billing payloads are persisted by DaycareAttendanceRecord.
-- crm_students is the canonical student table (BIGINT primary key).
CREATE TABLE IF NOT EXISTS crm_daycare_attendance (
    id VARCHAR(80) PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES crm_students(id) ON DELETE RESTRICT,
    attendance_date DATE NOT NULL,
    payload TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_daycare_attendance_date
    ON crm_daycare_attendance (attendance_date);

CREATE INDEX IF NOT EXISTS idx_daycare_attendance_student_date
    ON crm_daycare_attendance (student_id, attendance_date);
