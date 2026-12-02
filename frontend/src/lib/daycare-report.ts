import type { CareVisit } from "./daycare-store";
import { inRange, periodRange } from "./report-period";

export function completedCareHours(visit: CareVisit) {
  if (visit.status === "Absent" || !visit.checkOut) return 0;
  const duration = Date.parse(visit.checkOut) - Date.parse(visit.checkIn);
  return Number.isFinite(duration) && duration > 0 ? duration / 3600000 : 0;
}

export function daycareMonthlyReport(visits: CareVisit[], year: number, month: number) {
  const range = periodRange({ mode: "month", date: "", year, month });
  // Manual daycare payments must not create invented attendance sessions or hours.
  const rows = visits
    .filter((visit) => !visit.billingDetails && inRange(visit.date, range))
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.checkIn.localeCompare(b.checkIn) ||
        a.id.localeCompare(b.id),
    );
  const summarize = (records: CareVisit[]) => ({
    completed: records.filter(
      (v) => v.status !== "Absent" && v.checkOut && completedCareHours(v) > 0,
    ).length,
    inProgress: records.filter((v) => v.status !== "Absent" && !v.checkOut).length,
    absent: records.filter((v) => v.status === "Absent").length,
    hours: records.reduce((total, v) => total + completedCareHours(v), 0),
    // Canonical amounts already include package rules and adjustments. Never add them again.
    amount: records.reduce((total, v) => total + (v.checkOut ? (v.amount ?? 0) : 0), 0),
  });
  const students = [...new Set(rows.map((v) => v.studentId))]
    .map((studentId) => {
      const records = rows.filter((v) => v.studentId === studentId);
      return {
        studentId,
        name: records[records.length - 1]?.studentName ?? studentId,
        days: new Set(records.filter((v) => v.status !== "Absent").map((v) => v.date)).size,
        ...summarize(records),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  return { rows, students, ...summarize(rows) };
}
