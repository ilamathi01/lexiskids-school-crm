-- Idempotent baseline: safe on a fresh database and on an existing one created by Hibernate.
CREATE SEQUENCE IF NOT EXISTS crm_attendance_seq START WITH 1 INCREMENT BY 1;

-- student_id references a student owned by another service, so there is deliberately no foreign key.
CREATE TABLE IF NOT EXISTS crm_attendance (
    id              BIGINT PRIMARY KEY,
    attendance_date DATE         NOT NULL,
    remarks         VARCHAR(255),
    status          VARCHAR(255) NOT NULL,
    student_id      BIGINT       NOT NULL,
    class_name      VARCHAR(100),
    check_in_time   VARCHAR(255),
    check_out_time  VARCHAR(255)
);

CREATE INDEX IF NOT EXISTS idx_attendance_student ON crm_attendance (student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON crm_attendance (attendance_date);
