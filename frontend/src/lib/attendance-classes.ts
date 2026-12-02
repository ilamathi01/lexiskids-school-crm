import type { Student } from "@/data/students";

export const attendanceClasses = ["Playschool", "Nursery", "LKG", "UKG", "Day Care"] as const;
export type AttendanceClass = (typeof attendanceClasses)[number];
export const regularClasses = attendanceClasses.filter((c) => c !== "Day Care");
export function attendanceClass(className: string) {
  return className === "Play Group" ? "Playschool" : className;
}
export function attendanceStudents(students: Student[], cls: AttendanceClass) {
  return students.filter(
    (s) =>
      s.status === "Active" &&
      (cls === "Day Care"
        ? s.daycare || String(s.className) === cls
        : attendanceClass(s.className) === cls),
  );
}
