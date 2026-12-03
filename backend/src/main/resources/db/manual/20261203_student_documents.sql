-- Apply before enabling the Spring/S3 student document integration.
CREATE TABLE IF NOT EXISTS crm_student_documents (
    owner_name VARCHAR(100) NOT NULL,
    student_id BIGINT NOT NULL REFERENCES crm_students(id) ON DELETE CASCADE,
    kind VARCHAR(20) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    uploaded_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (owner_name, student_id, kind)
);
