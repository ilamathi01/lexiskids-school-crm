-- Idempotent baseline: safe on a fresh database and on an existing one created by Hibernate.
-- student_id columns reference students owned by another service, so there are deliberately no foreign keys.
CREATE SEQUENCE IF NOT EXISTS crm_fee_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS crm_payment_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS crm_expense_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS crm_fee (
    id            BIGINT PRIMARY KEY,
    activity      VARCHAR(255),
    discount      NUMERIC(38, 2),
    due_date      DATE,
    fee_type      VARCHAR(255) NOT NULL,
    paid_amount   NUMERIC(38, 2),
    status        VARCHAR(255),
    term_or_month VARCHAR(255),
    total_amount  NUMERIC(38, 2) NOT NULL,
    student_id    BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_fee_structures (
    id            BIGINT PRIMARY KEY,
    academic_year VARCHAR(255) NOT NULL,
    amount        NUMERIC(38, 2) NOT NULL,
    discount      NUMERIC(38, 2) NOT NULL,
    due_date      DATE,
    term_number   INTEGER NOT NULL,
    student_id    BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_fee_payments (
    id                    BIGINT PRIMARY KEY,
    amount                NUMERIC(38, 2) NOT NULL,
    notes                 VARCHAR(255),
    payment_date          TIMESTAMP NOT NULL,
    payment_method        VARCHAR(255) NOT NULL,
    receipt_number        VARCHAR(255),
    transaction_reference VARCHAR(255),
    fee_structure_id      BIGINT NOT NULL,
    student_id            BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_expenses (
    id             BIGINT PRIMARY KEY,
    amount         NUMERIC(38, 2) NOT NULL,
    bill_path      VARCHAR(255),
    bill_name      VARCHAR(255),
    category       VARCHAR(255) NOT NULL,
    description    VARCHAR(255),
    expense_date   DATE NOT NULL,
    notes          VARCHAR(255),
    payment_method VARCHAR(255),
    vendor         VARCHAR(255)
);

ALTER TABLE crm_expenses ADD COLUMN IF NOT EXISTS bill_name VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_fee_student ON crm_fee (student_id);
CREATE INDEX IF NOT EXISTS idx_fee_structures_student ON crm_fee_structures (student_id);
CREATE INDEX IF NOT EXISTS idx_fee_payments_student ON crm_fee_payments (student_id);
CREATE INDEX IF NOT EXISTS idx_fee_payments_structure ON crm_fee_payments (fee_structure_id);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON crm_expenses (expense_date);
