import { initialStudents, type Student } from "@/data/students";

const key = "playschool-students";
export function loadStudents(): Student[] {
  if (typeof window === "undefined") return initialStudents;
  try {
    const saved = JSON.parse(window.localStorage.getItem(key) ?? "null");
    return Array.isArray(saved) ? saved : initialStudents;
  } catch {
    return initialStudents;
  }
}
export function saveStudents(students: Student[]) {
  window.localStorage.setItem(key, JSON.stringify(students));
}
