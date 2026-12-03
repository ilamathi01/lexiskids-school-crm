import { queryOptions } from "@tanstack/react-query";
import { apiRequest } from "@/api";
import {
  calendarMonthRange,
  eventCategories,
  validateEvent,
  type CalendarEvent,
  type EventDraft,
} from "@/lib/calendar-events";

type ApiCalendarEvent = {
  id: number;
  title: string;
  eventDate: string;
  endDate: string | null;
  eventTime: string | null;
  eventType: string | null;
  description: string | null;
  location: string | null;
};

function mapCalendarEvent(event: ApiCalendarEvent): CalendarEvent {
  const rawCategory = event.eventType ?? "Events";
  const category = eventCategories.find((value) => value === rawCategory);
  if (!category) {
    throw new Error(`Unknown calendar event category: ${rawCategory}`);
  }
  return {
    id: String(event.id),
    title: event.title,
    start_date: event.eventDate,
    end_date: event.endDate,
    time: event.eventTime?.slice(0, 5) ?? "",
    category,
    description: event.description ?? "",
    location: event.location ?? "",
  };
}

export const calendarQuery = (year: number, month: number) =>
  queryOptions({
    queryKey: ["calendar-events", year, month],
    queryFn: async ({ signal }): Promise<CalendarEvent[]> => {
      const { start, end } = calendarMonthRange(year, month);
      const params = new URLSearchParams({ startDate: start, endDate: end });
      const events = await apiRequest<ApiCalendarEvent[]>(`/calendar/range?${params}`, {
        signal,
      });
      return events.map(mapCalendarEvent);
    },
  });

export async function saveCalendarEvent(draft: EventDraft): Promise<CalendarEvent> {
  const validation = validateEvent(draft);
  if (validation) throw new Error(validation);
  const saved = await apiRequest<ApiCalendarEvent>("/calendar", {
    method: "POST",
    body: JSON.stringify({
      title: draft.title.trim(),
      eventDate: draft.start_date,
      endDate: draft.end_date || null,
      eventTime: draft.time || null,
      eventType: draft.category,
      description: draft.description.trim(),
      location: draft.location.trim(),
    }),
  });
  return mapCalendarEvent(saved);
}
