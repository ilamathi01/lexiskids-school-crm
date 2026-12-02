import { supabase } from "@/integrations/supabase/client";
import type { Json, Tables } from "@/integrations/supabase/types";
import type { Student } from "@/data/students";

export const documentKinds = {
  aadhaar: "Aadhaar Card",
  birth: "Birth Certificate",
  photo: "Student Photo",
  guardian: "Parent/Guardian ID Proof",
  other: "Other Documents",
} as const;
export type DocumentKind = keyof typeof documentKinds;
export type StudentDocument = Tables<"student_documents">;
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
export async function loadStudentProfiles(local: Student[]) {
  const { data, error } = await supabase.from("student_profiles").select("details");
  if (error) throw error;
  return mergeStudentProfiles(
    local,
    (data ?? []).map((row) => row.details as unknown as Student),
  );
}
export async function saveStudentProfile(student: Student) {
  const { error } = await supabase.from("student_profiles").upsert(
    {
      student_id: student.id,
      details: student as unknown as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "owner_id,student_id" },
  );
  if (error) throw error;
}
export async function loadStudentDocuments(studentId: string) {
  const { data, error } = await supabase
    .from("student_documents")
    .select("*")
    .eq("student_id", studentId);
  if (error) throw error;
  return data ?? [];
}
export async function uploadStudentDocument(
  student: Student,
  kind: DocumentKind,
  file: File,
  previous?: StudentDocument,
) {
  const contentType = validateStudentFile(file);
  const { data, error: authError } = await supabase.auth.getUser();
  if (authError || !data.user) throw new Error("Sign in to upload student documents.");
  await saveStudentProfile(student);
  const path = `${data.user.id}/${student.id}/${kind}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const bucket = supabase.storage.from("student-documents");
  const { error: uploadError } = await bucket.upload(path, file, { contentType, upsert: false });
  if (uploadError) throw uploadError;
  const { data: saved, error } = await supabase
    .from("student_documents")
    .upsert(
      {
        student_id: student.id,
        kind,
        file_name: file.name,
        file_path: path,
        content_type: contentType,
        file_size: file.size,
        uploaded_at: new Date().toISOString(),
      },
      { onConflict: "owner_id,student_id,kind" },
    )
    .select()
    .single();
  if (error) {
    await bucket.remove([path]);
    throw error;
  }
  // Switch the reference only after the new file and metadata are safely saved.
  if (previous) await bucket.remove([previous.file_path]);
  return saved;
}
export async function studentDocumentUrl(document: StudentDocument) {
  const { data, error } = await supabase.storage
    .from("student-documents")
    .createSignedUrl(document.file_path, 300);
  if (error || !data?.signedUrl) throw new Error("Could not open this document. Please try again.");
  return data.signedUrl;
}
