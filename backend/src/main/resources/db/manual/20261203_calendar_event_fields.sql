-- Apply before deploying the calendar backend changes when Hibernate uses ddl-auto=validate.
-- These nullable columns preserve existing single-day events.
ALTER TABLE crm_calendar_event ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE crm_calendar_event ADD COLUMN IF NOT EXISTS event_time TIME;
ALTER TABLE crm_calendar_event ADD COLUMN IF NOT EXISTS location VARCHAR(255);
