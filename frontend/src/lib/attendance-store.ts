// Saved class attendance, kept in this browser until a backend table replaces it.
export const attendanceStatuses = ["Present", "Absent", "Leave", "Late"] as const;
export type AttendanceStatus = (typeof attendanceStatuses)[number];
export type AttendanceRecord = {
  date: string;
  studentId: string;
  studentName: string;
  className: string;
  status: AttendanceStatus;
  remarks?: string;
};

const key = "playschool-attendance-records";

export function loadAttendance(): AttendanceRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(raw)
      ? raw.filter((r) => r && typeof r.date === "string" && attendanceStatuses.includes(r.status))
      : [];
  } catch {
    return [];
  }
}

/** Replace the records for one class on one date (re-saving overwrites, never duplicates). */
export function mergeAttendance(
  existing: AttendanceRecord[],
  date: string,
  className: string,
  records: AttendanceRecord[],
) {
  return [...existing.filter((r) => !(r.date === date && r.className === className)), ...records];
}

export function saveClassAttendance(date: string, className: string, records: AttendanceRecord[]) {
  const next = mergeAttendance(loadAttendance(), date, className, records);
  window.localStorage.setItem(key, JSON.stringify(next));
  return next;
}
