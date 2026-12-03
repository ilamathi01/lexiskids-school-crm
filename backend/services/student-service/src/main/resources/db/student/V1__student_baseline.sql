-- Idempotent baseline: safe on a fresh database and on an existing one created by Hibernate.
CREATE SEQUENCE IF NOT EXISTS crm_student_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS crm_parent_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS crm_parents (
    id              BIGINT PRIMARY KEY,
    name            VARCHAR(255) NOT NULL,
    phone           VARCHAR(255),
    email           VARCHAR(255),
    address         VARCHAR(255),
    whatsapp_number VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS crm_students (
    id                      BIGINT PRIMARY KEY,
    name                    VARCHAR(255),
    class_name              VARCHAR(255),
    date_of_birth           DATE,
    joining_date            DATE,
    gender                  VARCHAR(255),
    admission_number        VARCHAR(255),
    guardian_relationship   VARCHAR(255),
    notes                   TEXT,
    status                  VARCHAR(255),
    parent_id               BIGINT,
    parent_name             VARCHAR(255),
    phone                   VARCHAR(255),
    whatsapp                VARCHAR(255),
    emergency_contact       VARCHAR(255),
    emergency_contact_name  VARCHAR(255),
    activities              VARCHAR(255),
    documents               VARCHAR(255),
    daycare                 SMALLINT,
    activities_json         VARCHAR(255),
    documents_json          VARCHAR(255),
    is_daycare              BOOLEAN
);

-- Columns added after the original schema; no-ops when the table already has them.
ALTER TABLE crm_students ADD COLUMN IF NOT EXISTS gender VARCHAR(255);
ALTER TABLE crm_students ADD COLUMN IF NOT EXISTS admission_number VARCHAR(255);
ALTER TABLE crm_students ADD COLUMN IF NOT EXISTS guardian_relationship VARCHAR(255);
ALTER TABLE crm_students ADD COLUMN IF NOT EXISTS notes TEXT;

CREATE TABLE IF NOT EXISTS crm_daycare_packages (
    id           BIGSERIAL PRIMARY KEY,
    package_name VARCHAR(255) NOT NULL,
    category     VARCHAR(255) NOT NULL,
    start_time   VARCHAR(255),
    end_time     VARCHAR(255),
    fee          NUMERIC(38, 2),
    active       INTEGER NOT NULL DEFAULT 1,
    created_at   TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_tuition_programs (
    id            BIGSERIAL PRIMARY KEY,
    program_name  VARCHAR(255) NOT NULL UNIQUE,
    description   VARCHAR(255),
    monthly_fee   NUMERIC(38, 2) NOT NULL,
    active        INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS crm_student_documents (
    owner_name   VARCHAR(100) NOT NULL,
    student_id   BIGINT NOT NULL REFERENCES crm_students(id) ON DELETE CASCADE,
    kind         VARCHAR(20) NOT NULL,
    file_name    VARCHAR(255) NOT NULL,
    file_path    VARCHAR(255) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    file_size    BIGINT NOT NULL,
    uploaded_at  TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (owner_name, student_id, kind)
);
