import { apiFetch } from "@/lib/session";

export const attendanceStatuses = ["Present", "Absent", "Leave", "Late"] as const;
export type AttendanceStatus = (typeof attendanceStatuses)[number];
export type AttendanceRecord = {
  id?: number;
  date: string;
  studentId: string;
  studentName: string;
  className: string;
  status: AttendanceStatus;
  remarks?: string;
};

type BackendAttendance = {
  id?: number;
  attendanceDate: string;
  studentId: number | string;
  status: string;
  remarks?: string | null;
  className?: string | null;
};

const DEMO_ATTENDANCE_KEY = "lexis-demo-attendance-v1";

export function mergeAttendance(
  existing: AttendanceRecord[],
  date: string,
  className: string,
  replacement: AttendanceRecord[],
): AttendanceRecord[] {
  const kept = existing.filter((row) => !(row.date === date && row.className === className));
  return [...kept, ...replacement];
}

export function loadDemoAttendance(): AttendanceRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DEMO_ATTENDANCE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as AttendanceRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveDemoAttendance(
  date: string,
  className: string,
  records: AttendanceRecord[],
): AttendanceRecord[] {
  const next = mergeAttendance(loadDemoAttendance(), date, className, records);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DEMO_ATTENDANCE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors in constrained browsers
    }
  }
  return next;
}

const normalize = (row: BackendAttendance): AttendanceRecord => {
  const status = row.status.toLowerCase();
  if (!attendanceStatuses.some((item) => item.toLowerCase() === status)) {
    throw new Error(`Unknown attendance status returned by server: ${row.status}`);
  }
  return {
    ...(row.id !== undefined ? { id: row.id } : {}),
    date: row.attendanceDate,
    studentId: String(row.studentId),
    studentName: "",
    className: row.className ?? "",
    status: attendanceStatuses.find((item) => item.toLowerCase() === status)!,
    remarks: row.remarks ?? "",
  };
};

async function checkedJson<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      body && typeof body === "object" && "message" in body
        ? String(body.message)
        : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return body as T;
}

export async function loadAttendance(
  date?: string,
  className?: string,
): Promise<AttendanceRecord[]> {
  const path = date ? `/api/attendance/date/${encodeURIComponent(date)}` : "/api/attendance";
  const rows = await checkedJson<BackendAttendance[]>(await apiFetch(path));
  return rows.map(normalize).filter((row) => !className || row.className === className);
}

export async function saveClassAttendance(
  date: string,
  className: string,
  records: AttendanceRecord[],
): Promise<AttendanceRecord[]> {
  const payload = {
    date,
    className,
    records: records.map((record) => ({
      studentId: Number(record.studentId),
      status: record.status.toUpperCase(),
      remarks: record.remarks ?? "",
    })),
  };
  if (
    payload.records.some(
      (record) => !Number.isSafeInteger(record.studentId) || record.studentId <= 0,
    )
  ) {
    throw new Error("Student record has an invalid database ID. Refresh the student list.");
  }
  const rows = await checkedJson<BackendAttendance[]>(
    await apiFetch("/api/attendance/class-register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  );
  return rows.map(normalize);
}

export async function loadAttendanceReport(): Promise<AttendanceRecord[]> {
  const [records, studentsResponse] = await Promise.all([
    loadAttendance(),
    apiFetch("/api/students"),
  ]);
  const students: unknown = await studentsResponse.json().catch(() => null);
  if (!studentsResponse.ok || !Array.isArray(students)) {
    throw new Error(
      `Unable to load student names for attendance report (${studentsResponse.status})`,
    );
  }
  type BackendStudentSummary = { id?: number | string; studentName?: string | null };
  const names = new Map<string, string>(
    (students as BackendStudentSummary[]).map((student) => [
      String(student.id ?? ""),
      String(student.studentName ?? "Unknown student"),
    ]),
  );
  return records.map((record) => ({
    ...record,
    studentName: names.get(record.studentId) ?? "Unknown student",
  }));
}
