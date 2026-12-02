export type ReportMode = "day" | "month" | "year";
export type ReportPeriod = { mode: ReportMode; date: string; month: number; year: number };
export type DateRange = { start: string; end: string };
export const reportMonths = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
export const reportTimezone = "Asia/Kolkata";

export function reportToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: reportTimezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  return ["year", "month", "day"]
    .map((type) => parts.find((part) => part.type === type)?.value ?? "")
    .join("-");
}
export function isoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
export function moveDay(value: string, offset: number) {
  if (!validDate(value)) throw new Error("Invalid report date");
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}
function monthStart(year: number, month: number) {
  return new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
}
export function periodRange(period: ReportPeriod): DateRange {
  if (period.mode === "day") return { start: period.date, end: moveDay(period.date, 1) };
  if (
    !Number.isInteger(period.year) ||
    period.year < 100 ||
    period.year > 9998 ||
    !Number.isInteger(period.month) ||
    period.month < 0 ||
    period.month > 11
  )
    throw new Error("Invalid report period");
  return period.mode === "year"
    ? { start: monthStart(period.year, 0), end: monthStart(period.year + 1, 0) }
    : {
        start: monthStart(period.year, period.month),
        end: monthStart(period.year, period.month + 1),
      };
}
export const inRange = (date: string, range: DateRange) =>
  validDate(date) && date >= range.start && date < range.end;
export function periodLabel(period: ReportPeriod) {
  return period.mode === "day"
    ? new Date(`${period.date}T00:00:00`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : period.mode === "month"
      ? `${reportMonths[period.month]} ${period.year}`
      : String(period.year);
}
