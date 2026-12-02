import { describe, expect, it } from "vitest";
import {
  calendarMonth,
  deviceDate,
  monthGrid,
  eventsInMonth,
  eventsOnDate,
  validateEvent,
  type CalendarEvent,
} from "@/lib/calendar-events";

const event: CalendarEvent = {
  id: "1",
  title: "School break",
  start_date: "2026-12-30",
  end_date: "2027-01-03",
  time: "",
  category: "School holidays",
  description: "",
  location: "",
};
describe("Calendar rules", () => {
  it("uses the device's current date and month instead of a fixed development month", () => {
    const now = new Date(2031, 4, 9, 12);
    expect(deviceDate(now)).toBe("2031-05-09");
    expect(calendarMonth(now)).toEqual({ y: 2031, m: 4 });
  });
  it("calculates leap-year days and weekday alignment", () => {
    expect(monthGrid(2028, 1)).toEqual({ first: 2, days: 29 });
    expect(monthGrid(2027, 1).days).toBe(28);
  });
  it("includes a multi-day event in both months and on each covered date", () => {
    expect(eventsInMonth([event], 2027, 0, "All")).toEqual([event]);
    expect(eventsInMonth([event], 2026, 11, "All")).toEqual([event]);
    expect(eventsOnDate([event], "2027-01-03")).toEqual([event]);
    expect(eventsOnDate([event], "2027-01-04")).toEqual([]);
  });
  it("filters Calendar events by category", () => {
    expect(eventsInMonth([event], 2027, 0, "Events")).toEqual([]);
    expect(eventsInMonth([event], 2027, 0, "School holidays")).toEqual([event]);
  });
  it("keeps October, November and December events separate by selected month and year", () => {
    const october = { ...event, id: "oct", start_date: "2026-10-15", end_date: null };
    const november = { ...event, id: "nov", start_date: "2026-11-15", end_date: null };
    const december = { ...event, id: "dec", start_date: "2026-12-15", end_date: null };
    const otherYear = { ...event, id: "other", start_date: "2027-11-15", end_date: null };
    const events = [october, november, december, otherYear];
    expect(eventsInMonth(events, 2026, 9, "All")).toEqual([october]);
    expect(eventsInMonth(events, 2026, 10, "All")).toEqual([november]);
    expect(eventsInMonth(events, 2026, 11, "All")).toEqual([december]);
    expect(eventsInMonth(events, 2027, 10, "School holidays")).toEqual([otherYear]);
    expect(eventsInMonth(events, 2026, 10, "Events")).toEqual([]);
  });
  it("rejects an end date before the start date", () => {
    expect(validateEvent({ ...event, end_date: "2026-12-29" })).not.toBeNull();
    expect(validateEvent({ ...event, end_date: null })).toBeNull();
  });
  it("rejects impossible dates and times", () => {
    expect(validateEvent({ ...event, start_date: "2026-02-30" })).not.toBeNull();
    expect(validateEvent({ ...event, time: "24:00" })).not.toBeNull();
  });
});
