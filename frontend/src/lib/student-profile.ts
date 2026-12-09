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

// Validate student document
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

  if (!expected || (file.type && file.type !== expected)) {
    throw new Error("Choose a PDF, JPG, JPEG or PNG file.");
  }

  if (file.size <= 0 || file.size > studentFileLimit) {
    throw new Error("Choose a non-empty file no larger than 10 MB.");
  }

  return expected;
}

// Merge student profiles
export function mergeStudentProfiles(local: Student[], remote: Student[]) {
  const records = new Map(local.map((student) => [student.id, student]));

  for (const student of remote) {
    records.set(student.id, {
      ...records.get(student.id),
      ...student,
    });
  }

  return [...records.values()];
}

// Load actual student profiles from Supabase
export async function loadStudentProfiles(_local: Student[]) {
  const students: Student[] = [];
  const pageSize = 500;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from("student_profiles")
      .select("student_id, details")
      .order("student_id")
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw error;
    }

    const rows = data ?? [];

    students.push(
      ...rows.map((row) => ({
        ...(row.details as unknown as Student),
        id: row.student_id,
      })),
    );

    if (rows.length < pageSize) {
      return students;
    }
  }
}

// Existing delete functionality - unchanged
export async function deleteStudentProfile(studentId: string) {
  const { data: auth, error: authError } = await supabase.auth.getUser();

  if (authError || !auth.user) {
    throw new Error("Sign in with a school account.");
  }

  const { count, error: documentError } = await supabase
    .from("student_documents")
    .select("student_id", {
      count: "exact",
      head: true,
    })
    .eq("owner_id", auth.user.id)
    .eq("student_id", studentId);

  if (documentError) {
    throw documentError;
  }

  if (count !== 0) {
    throw new Error(
      "This student has uploaded documents. Contact your administrator before deleting.",
    );
  }

  const { data, error } = await supabase
    .from("student_profiles")
    .delete()
    .eq("owner_id", auth.user.id)
    .eq("student_id", studentId)
    .select("student_id");

  if (error) {
    throw error;
  }

  if (data?.length !== 1) {
    throw new Error("Student was not deleted. Check database permissions with your administrator.");
  }
}

// Save student profile
export async function saveStudentProfile(student: Student) {
  const { error } = await supabase.from("student_profiles").upsert(
    {
      student_id: student.id,
      details: student as unknown as Json,
      updated_at: new Date().toISOString(),
    },
    {
      onConflict: "owner_id,student_id",
    },
  );

  if (error) {
    throw error;
  }
}

// Load student documents
export async function loadStudentDocuments(studentId: string) {
  const { data, error } = await supabase
    .from("student_documents")
    .select("*")
    .eq("student_id", studentId);

  if (error) {
    throw error;
  }

  return data ?? [];
}

// Upload student document
export async function uploadStudentDocument(
  student: Student,
  kind: DocumentKind,
  file: File,
  previous?: StudentDocument,
) {
  const contentType = validateStudentFile(file);

  const { data, error: authError } = await supabase.auth.getUser();

  if (authError || !data.user) {
    throw new Error("Sign in to upload student documents.");
  }

  await saveStudentProfile(student);

  const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

  const path = `${data.user.id}/${student.id}/${kind}/` + `${crypto.randomUUID()}-${safeFileName}`;

  const bucket = supabase.storage.from("student-documents");

  const { error: uploadError } = await bucket.upload(path, file, {
    contentType,
    upsert: false,
  });

  if (uploadError) {
    throw uploadError;
  }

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
      {
        onConflict: "owner_id,student_id,kind",
      },
    )
    .select()
    .single();

  if (error) {
    await bucket.remove([path]);
    throw error;
  }

  // Remove the previous file after saving the new document.
  if (previous) {
    await bucket.remove([previous.file_path]);
  }

  return saved;
}

// Generate secure student document URL
export async function studentDocumentUrl(document: StudentDocument) {
  const { data, error } = await supabase.storage
    .from("student-documents")
    .createSignedUrl(document.file_path, 300);

  if (error || !data?.signedUrl) {
    throw new Error("Could not open this document. Please try again.");
  }

  return data.signedUrl;
}
