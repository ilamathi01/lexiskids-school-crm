import type { AttendanceRecord } from "./attendance-store";
import { inRange, type DateRange } from "./report-period";

export type AttendanceFilter = {
  range: DateRange;
  className?: string | undefined;
  search?: string | undefined;
};

export function filterAttendance(records: AttendanceRecord[], f: AttendanceFilter) {
  const q = (f.search ?? "").trim().toLowerCase();
  return records
    .filter(
      (r) =>
        inRange(r.date, f.range) &&
        (!f.className || r.className === f.className) &&
        (!q || r.studentName.toLowerCase().includes(q)),
    )
    .sort((a, b) => a.date.localeCompare(b.date) || a.studentName.localeCompare(b.studentName));
}

/** Late counts as attended; percentage is attended ÷ marked days. */
export function percent(attended: number, marked: number) {
  return marked === 0 ? null : Math.round((attended / marked) * 1000) / 10;
}

export function summarize(records: AttendanceRecord[]) {
  const c = { Present: 0, Absent: 0, Leave: 0, Late: 0 };
  records.forEach((r) => {
    c[r.status]++;
  });
  return {
    students: new Set(records.map((r) => r.studentId)).size,
    ...c,
    marked: records.length,
    percent: percent(c.Present + c.Late, records.length),
  };
}

export function byStudent(records: AttendanceRecord[]) {
  const map = new Map<string, AttendanceRecord[]>();
  records.forEach((r) => map.set(r.studentId, [...(map.get(r.studentId) ?? []), r]));
  return [...map.values()]
    .map((rs) => ({
      studentId: rs[0]!.studentId,
      name: rs[0]!.studentName,
      className: rs[0]!.className,
      ...summarize(rs),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
