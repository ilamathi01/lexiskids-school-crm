-- Apply before deploying the calendar backend changes when Hibernate uses ddl-auto=validate.
-- These nullable columns preserve existing single-day events.
ALTER TABLE crm_calendar_event ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE crm_calendar_event ADD COLUMN IF NOT EXISTS event_time TIME;
ALTER TABLE crm_calendar_event ADD COLUMN IF NOT EXISTS location VARCHAR(255);

DO $$
DECLARE
    existing_type TEXT;
BEGIN
    SELECT data_type INTO existing_type
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'crm_calendar_event'
      AND column_name = 'event_time';

    IF existing_type IN ('character varying', 'character', 'text') THEN
        ALTER TABLE crm_calendar_event
            ALTER COLUMN event_time TYPE TIME WITHOUT TIME ZONE
            USING event_time::TIME WITHOUT TIME ZONE;
    ELSIF existing_type IS DISTINCT FROM 'time without time zone' THEN
        RAISE EXCEPTION 'Unsupported calendar event_time column type: %', existing_type;
    END IF;
END $$;
