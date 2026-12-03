import { apiRequest } from "@/api";
import type { Student } from "@/data/students";

export const documentKinds = {
  aadhaar: "Aadhaar Card",
  birth: "Birth Certificate",
  photo: "Student Photo",
  guardian: "Parent/Guardian ID Proof",
  other: "Other Documents",
} as const;
export type DocumentKind = keyof typeof documentKinds;
export type StudentDocument = {
  student_id: string;
  kind: DocumentKind;
  file_name: string;
  file_path: string;
  content_type: string;
  file_size: number;
  uploaded_at: string;
};
export const studentFileLimit = 10 * 1024 * 1024;
export function validateStudentFile(file: Pick<File, "name" | "size" | "type">) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const expected =
    extension === "pdf"
      ? "application/pdf"
      : extension === "png"
        ? "image/png"
        : ["jpg", "jpeg"].includes(extension ?? "")
          ? "image/jpeg"
          : undefined;
  if (!expected || (file.type && file.type !== expected))
    throw new Error("Choose a PDF, JPG, JPEG or PNG file.");
  if (file.size <= 0 || file.size > studentFileLimit)
    throw new Error("Choose a non-empty file no larger than 10 MB.");
  return expected;
}
export function mergeStudentProfiles(local: Student[], remote: Student[]) {
  const records = new Map(local.map((student) => [student.id, student]));
  for (const student of remote) records.set(student.id, { ...records.get(student.id), ...student });
  return [...records.values()];
}
export async function loadStudentDocuments(studentId: string) {
  return apiRequest<StudentDocument[]>(`/students/${encodeURIComponent(studentId)}/documents`);
}
export async function uploadStudentDocument(student: Student, kind: DocumentKind, file: File) {
  validateStudentFile(file);
  const form = new FormData();
  form.append("file", file);
  return apiRequest<StudentDocument>(
    `/students/${encodeURIComponent(student.id)}/documents/${kind}`,
    { method: "POST", body: form },
  );
}
export async function studentDocumentUrl(document: StudentDocument) {
  const result = await apiRequest<{ url: string }>(
    `/students/${encodeURIComponent(document.student_id)}/documents/${document.kind}/url`,
  );
  return result.url;
}
