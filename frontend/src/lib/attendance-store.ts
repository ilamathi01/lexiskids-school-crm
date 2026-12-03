import { apiRequest } from "@/api";
import { loadStudents } from "@/lib/student-store";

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

type AttendanceApiRecord = {
  attendanceDate: string;
  studentId: number;
  className?: string;
  status: string;
  remarks?: string;
};

const getToken = () =>
  typeof window === "undefined"
    ? undefined
    : (sessionStorage.getItem("schoolCrmToken") ?? undefined);

export function mergeAttendance(
  existing: AttendanceRecord[],
  date: string,
  className: string,
  records: AttendanceRecord[],
): AttendanceRecord[] {
  return [
    ...existing.filter((record) => !(record.date === date && record.className === className)),
    ...records,
  ];
}

export async function loadAttendance(): Promise<AttendanceRecord[]> {
  const [rows, students] = await Promise.all([
    apiRequest<AttendanceApiRecord[]>("/attendance", { token: getToken() }),
    loadStudents(),
  ]);

  const studentsById = new Map(students.map((student) => [student.id, student]));

  return rows.flatMap((row) => {
    const status = attendanceStatuses.find(
      (item) => item.toUpperCase() === row.status.toUpperCase(),
    );
    if (!status) throw new Error("Invalid saved student attendance status.");

    const student = studentsById.get(String(row.studentId));

    return [
      {
        date: row.attendanceDate,
        studentId: String(row.studentId),
        studentName: student?.name ?? `Student ${row.studentId}`,
        className: row.className ?? student?.className ?? "Unknown class",
        status,
        remarks: row.remarks ?? undefined,
      },
    ];
  });
}

export async function saveClassAttendance(
  date: string,
  className: string,
  records: AttendanceRecord[],
): Promise<void> {
  const requestRecords = records.map((record) => {
    const studentId = Number(record.studentId);
    if (!Number.isSafeInteger(studentId) || studentId <= 0) {
      throw new Error(`Student ${record.studentName} has an invalid database ID.`);
    }
    return {
      studentId,
      status: record.status,
      remarks: record.remarks ?? "",
    };
  });

  await apiRequest<unknown>("/attendance/class-register", {
    method: "POST",
    token: getToken(),
    body: JSON.stringify({ date, className, records: requestRecords }),
  });
}
