import { describe, expect, it } from "vitest";
import { byStudent, filterAttendance, summarize } from "@/lib/attendance-report";
import { mergeAttendance, type AttendanceRecord } from "@/lib/attendance-store";

const r = (
  date: string,
  id: string,
  cls: string,
  status: AttendanceRecord["status"],
): AttendanceRecord => ({
  date,
  studentId: id,
  studentName: id === "a" ? "Aarav" : "Diya",
  className: cls,
  status,
});
const recs = [
  r("2026-09-30", "a", "LKG", "Present"),
  r("2026-10-01", "a", "LKG", "Present"),
  r("2026-10-02", "a", "LKG", "Absent"),
  r("2026-10-02", "d", "UKG", "Leave"),
  r("2026-10-31", "d", "UKG", "Late"),
  r("2026-11-01", "d", "UKG", "Present"),
];
const oct = { start: "2026-10-01", end: "2026-11-01" };

describe("attendance reports", () => {
  it("includes only records within the selected month", () => {
    expect(filterAttendance(recs, { range: oct }).map((x) => x.date)).toEqual([
      "2026-10-01",
      "2026-10-02",
      "2026-10-02",
      "2026-10-31",
    ]);
  });
  it("filters by class and student name", () => {
    expect(filterAttendance(recs, { range: oct, className: "UKG" })).toHaveLength(2);
    expect(filterAttendance(recs, { range: oct, search: "aar" })).toHaveLength(2);
  });
  it("counts statuses and treats late as attended", () => {
    const s = summarize(filterAttendance(recs, { range: oct }));
    expect(s).toMatchObject({ students: 2, Present: 1, Absent: 1, Leave: 1, Late: 1, percent: 50 });
  });
  it("returns no percentage when nothing was saved", () => {
    expect(summarize([]).percent).toBeNull();
  });
  it("gives per-student totals", () => {
    const a = byStudent(filterAttendance(recs, { range: oct })).find((x) => x.studentId === "a")!;
    expect([a.Present, a.Absent, a.percent]).toEqual([1, 1, 50]);
  });
  it("re-saving a class on the same date replaces earlier marks", () => {
    const next = mergeAttendance(recs, "2026-10-02", "LKG", [
      r("2026-10-02", "a", "LKG", "Present"),
    ]);
    expect(
      next.filter((x) => x.date === "2026-10-02" && x.className === "LKG").map((x) => x.status),
    ).toEqual(["Present"]);
    expect(next).toHaveLength(recs.length);
  });
});
