import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  calendarMonthRange,
  validateEvent,
  type CalendarEvent,
  type EventDraft,
} from "@/lib/calendar-events";

export const calendarQuery = (year: number, month: number) =>
  queryOptions({
    queryKey: ["calendar-events", year, month],
    queryFn: async ({ signal }): Promise<CalendarEvent[]> => {
      const { start, end } = calendarMonthRange(year, month);
      const { data, error } = await supabase
        .from("calendar_events")
        .select("id,title,start_date,end_date,time,category,description,location")
        .lte("start_date", end)
        .or(`end_date.gte.${start},and(end_date.is.null,start_date.gte.${start})`)
        .order("start_date")
        .order("time")
        .abortSignal(signal);
      if (error) throw error;
      return (data ?? []) as CalendarEvent[];
    },
  });

export async function saveCalendarEvent(draft: EventDraft): Promise<CalendarEvent> {
  const validation = validateEvent(draft);
  if (validation) throw new Error(validation);
  const { data, error } = await supabase
    .from("calendar_events")
    .insert({
      ...draft,
      title: draft.title.trim(),
      description: draft.description.trim(),
      location: draft.location.trim(),
    })
    .select("id,title,start_date,end_date,time,category,description,location")
    .single();
  if (error) throw error;
  return data as CalendarEvent;
}
