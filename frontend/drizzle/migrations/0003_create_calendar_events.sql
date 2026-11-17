CREATE TABLE public.calendar_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_by uuid NOT NULL DEFAULT auth.uid(),
 title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 200),
 start_date date NOT NULL,
 end_date date,
 time text NOT NULL DEFAULT '' CHECK (time = '' OR time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
 category text NOT NULL CHECK (category IN ('Government holidays','School holidays','Special days','Events','PTM','Workshops','Celebrations','Field trips')),
 description text NOT NULL DEFAULT '',
 location text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (end_date IS NULL OR end_date >= start_date)
);
GRANT SELECT, INSERT ON public.calendar_events TO authenticated;
GRANT ALL ON public.calendar_events TO service_role;
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY calendar_read_signed_in ON public.calendar_events FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL);
CREATE POLICY calendar_create_own ON public.calendar_events FOR INSERT TO authenticated WITH CHECK (created_by = (select auth.uid()));
CREATE INDEX calendar_events_dates ON public.calendar_events (start_date, end_date);