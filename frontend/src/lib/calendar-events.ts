import { validDate } from "@/lib/report-period";

export const eventCategories = [
  "Government holidays",
  "School holidays",
  "Special days",
  "Events",
  "PTM",
  "Workshops",
  "Celebrations",
  "Field trips",
] as const;
export type EventCategory = (typeof eventCategories)[number];
export type CalendarEvent = {
  id: string;
  title: string;
  start_date: string;
  end_date: string | null;
  time: string;
  category: EventCategory;
  description: string;
  location: string;
};
export type EventDraft = Omit<CalendarEvent, "id">;
export const pad = (n: number) => String(n).padStart(2, "0");
export function deviceDate(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
export function calendarMonth(now = new Date()) {
  return { y: now.getFullYear(), m: now.getMonth() };
}
export function monthGrid(year: number, month: number) {
  return { first: new Date(year, month, 1).getDay(), days: new Date(year, month + 1, 0).getDate() };
}
export function eventsOnDate(events: CalendarEvent[], date: string) {
  return events.filter((e) => e.start_date <= date && (e.end_date ?? e.start_date) >= date);
}
export function eventsInMonth(
  events: CalendarEvent[],
  year: number,
  month: number,
  category: EventCategory | "All",
) {
  const { start, end } = calendarMonthRange(year, month);
  return events
    .filter(
      (e) =>
        e.start_date <= end &&
        (e.end_date ?? e.start_date) >= start &&
        (category === "All" || e.category === category),
    )
    .sort((a, b) => (a.start_date + a.time).localeCompare(b.start_date + b.time));
}
export function calendarMonthRange(year: number, month: number) {
  return {
    start: `${year}-${pad(month + 1)}-01`,
    end: `${year}-${pad(month + 1)}-${pad(monthGrid(year, month).days)}`,
  };
}
export function validateEvent(draft: EventDraft): string | null {
  if (!draft.title.trim() || draft.title.trim().length > 200)
    return "Enter an event name of up to 200 characters.";
  if (!validDate(draft.start_date)) return "Choose a valid start date.";
  if (draft.end_date && (!validDate(draft.end_date) || draft.end_date < draft.start_date))
    return "End date must be on or after the start date.";
  if (!eventCategories.includes(draft.category)) return "Choose a valid category.";
  if (draft.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.time)) return "Choose a valid time.";
  return null;
}
