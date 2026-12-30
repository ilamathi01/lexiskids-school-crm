import { queryOptions } from "@tanstack/react-query";
import {
  calendarMonthRange,
  eventCategories,
  validateEvent,
  type CalendarEvent,
  type EventCategory,
  type EventDraft,
} from "@/lib/calendar-events";
import { apiFetch } from "@/lib/session";

type BackendCalendarEvent = {
  id?: number | string;
  title?: string | null;
  eventDate?: string | null;
  endDate?: string | null;
  eventTime?: string | null;
  eventType?: string | null;
  description?: string | null;
  location?: string | null;
};

function isoDate(value: string | null | undefined): string {
  return String(value ?? "").slice(0, 10);
}

function toCalendarEvent(row: BackendCalendarEvent): CalendarEvent {
  const category = row.eventType;
  return {
    id: String(row.id ?? ""),
    title: row.title ?? "Untitled event",
    start_date: isoDate(row.eventDate),
    end_date: row.endDate ? isoDate(row.endDate) : null,
    time: String(row.eventTime ?? "").slice(0, 5),
    category: eventCategories.includes(category as EventCategory)
      ? (category as EventCategory)
      : "Events",
    description: row.description ?? "",
    location: row.location ?? "",
  };
}

export const calendarQuery = (year: number, month: number) =>
  queryOptions({
    queryKey: ["calendar-events", year, month],
    queryFn: async ({ signal }): Promise<CalendarEvent[]> => {
      const { start, end } = calendarMonthRange(year, month);
      const url = `/api/calendar/range?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`;
      const response = await apiFetch(url, { signal });
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      const rows = (await response.json()) as BackendCalendarEvent[];
      return rows.map(toCalendarEvent).filter((event) => event.start_date);
    },
  });

export async function saveCalendarEvent(draft: EventDraft): Promise<CalendarEvent> {
  const validation = validateEvent(draft);
  if (validation) throw new Error(validation);
  const formattedTime = draft.time
    ? (() => {
        const [hour = 0, minute = 0] = draft.time.split(":").map(Number);
        return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`;
      })()
    : null;
  const response = await apiFetch("/api/calendar", {
    method: "POST",
    body: JSON.stringify({
      title: draft.title.trim(),
      description: draft.description.trim(),
      eventDate: draft.start_date,
      endDate: draft.end_date,
      eventTime: formattedTime,
      location: draft.location.trim(),
      eventType: draft.category,
    }),
  });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return toCalendarEvent((await response.json()) as BackendCalendarEvent);
}

export async function updateCalendarEvent(id: string, draft: EventDraft): Promise<CalendarEvent> {
  const validation = validateEvent(draft);
  if (validation) throw new Error(validation);
  const formattedTime = draft.time
    ? (() => {
        const [hour = 0, minute = 0] = draft.time.split(":").map(Number);
        return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`;
      })()
    : null;
  const response = await apiFetch(`/api/calendar/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({
      title: draft.title.trim(),
      description: draft.description.trim(),
      eventDate: draft.start_date,
      endDate: draft.end_date,
      eventTime: formattedTime,
      location: draft.location.trim(),
      eventType: draft.category,
    }),
  });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return toCalendarEvent((await response.json()) as BackendCalendarEvent);
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  const response = await apiFetch(`/api/calendar/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
}
