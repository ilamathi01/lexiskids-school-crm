-- Transactional school-fee payment receipts.
-- Back up the database and apply this migration before deploying the updated backend.
CREATE TABLE IF NOT EXISTS crm_fee_payment_receipts (
    id BIGSERIAL PRIMARY KEY,
    fee_id BIGINT NOT NULL REFERENCES crm_fee(id) ON DELETE RESTRICT,
    student_id BIGINT NOT NULL REFERENCES crm_students(id) ON DELETE RESTRICT,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    payment_date TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    payment_method VARCHAR(40) NOT NULL,
    receipt_number VARCHAR(80) NOT NULL,
    notes VARCHAR(300),
    CONSTRAINT uk_fee_receipt_number UNIQUE (receipt_number)
);

CREATE INDEX IF NOT EXISTS idx_fee_receipt_fee_date
    ON crm_fee_payment_receipts (fee_id, payment_date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_fee_receipt_student
    ON crm_fee_payment_receipts (student_id);
