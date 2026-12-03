-- Apply before deploying the student profile changes with ddl-auto=validate.
ALTER TABLE crm_students ADD COLUMN IF NOT EXISTS gender VARCHAR(255);
ALTER TABLE crm_students ADD COLUMN IF NOT EXISTS admission_number VARCHAR(255);
ALTER TABLE crm_students ADD COLUMN IF NOT EXISTS guardian_relationship VARCHAR(255);
ALTER TABLE crm_students ADD COLUMN IF NOT EXISTS notes TEXT;
