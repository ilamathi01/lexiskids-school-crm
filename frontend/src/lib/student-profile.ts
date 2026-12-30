import type { Student } from "@/data/students";
import { apiFetch } from "@/lib/session";

export const documentKinds = {
  aadhaar: "Aadhaar Card",
  birth: "Birth Certificate",
  photo: "Student Photo",
  guardian: "Parent/Guardian ID Proof",
  other: "Other Documents",
} as const;

export type DocumentKind = keyof typeof documentKinds;
export type StudentDocument = {
  id: number | string;
  student_id: number | string;
  kind: string;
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
  if (!expected || (file.type && file.type !== expected)) {
    throw new Error("Choose a PDF, JPG, JPEG or PNG file.");
  }
  if (file.size <= 0 || file.size > studentFileLimit) {
    throw new Error("Choose a non-empty file no larger than 10 MB.");
  }
  return expected;
}

export function mergeStudentProfiles(local: Student[], remote: Student[]) {
  const records = new Map(local.map((student) => [student.id, student]));
  for (const student of remote) records.set(student.id, { ...records.get(student.id), ...student });
  return [...records.values()];
}

const parseDate = (value: unknown): string => {
  const text = String(value ?? "");
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10).split("-").reverse().join("/");
  return text;
};

type BackendStudent = {
  id?: number | string;
  parentId?: number | null;
  studentName?: string | null;
  className?: string | null;
  gender?: string | null;
  admissionNumber?: string | null;
  dateOfBirth?: string | null;
  joiningDate?: string | null;
  status?: string | null;
  parentName?: string | null;
  phone?: string | null;
  whatsappNumber?: string | null;
  emergencyContact?: string | null;
  guardianRelationship?: string | null;
  parentEmail?: string | null;
  parentAddress?: string | null;
  notes?: string | null;
  activities?: string[] | null;
  documents?: string[] | null;
  daycare?: boolean | null;
};

function fromBackend(row: BackendStudent): Student {
  const className = row.className ?? "Play Group";
  return {
    id: String(row.id ?? ""),
    ...(row.parentId != null ? { parentId: row.parentId } : {}),
    name: row.studentName ?? "",
    className: ["Play Group", "Pre-KG", "LKG", "UKG"].includes(className)
      ? (className as Student["className"])
      : "Play Group",
    gender: row.gender ?? "",
    admissionNumber: row.admissionNumber ?? "",
    dob: parseDate(row.dateOfBirth),
    joined: parseDate(row.joiningDate),
    parent: row.parentName ?? "",
    phone: row.phone ?? "",
    whatsapp: row.whatsappNumber ?? row.phone ?? "",
    emergency: row.emergencyContact ?? "",
    guardianRelationship: row.guardianRelationship ?? "",
    email: row.parentEmail ?? "",
    address: row.parentAddress ?? "",
    status: row.status === "Left" ? "Left" : "Active",
    documents: row.documents ?? [],
    activities: row.activities ?? [],
    daycare: row.daycare === true,
    notes: row.notes ?? "",
  };
}

function toBackend(student: Student) {
  const dob = parseDate(student.dob).split("/").reverse().join("-");
  const joined = parseDate(student.joined).split("/").reverse().join("-");
  const parent = {
    name: student.parent,
    phone: student.phone,
    whatsappNumber: student.whatsapp,
    email: student.email ?? "",
    address: student.address ?? "",
  };
  return {
    studentName: student.name,
    className: student.className,
    gender: student.gender ?? "",
    admissionNumber: student.admissionNumber ?? "",
    dateOfBirth: /^\d{4}-\d{2}-\d{2}$/.test(dob) ? dob : null,
    joiningDate: /^\d{4}-\d{2}-\d{2}$/.test(joined) ? joined : null,
    status: student.status,
    guardianRelationship: student.guardianRelationship ?? "",
    notes: student.notes ?? "",
    emergencyContact: student.emergency,
    activities: student.activities,
    documents: student.documents,
    daycare: student.daycare,
    parentDetails: parent,
  };
}

async function responseError(response: Response, fallback: string): Promise<Error> {
  const body = await response.json().catch(() => null);
  if (body && typeof body === "object") {
    const msg =
      ("error" in body && typeof body.error === "string" && body.error) ||
      ("message" in body && typeof body.message === "string" && body.message);
    if (msg) return new Error(msg);
  }
  return new Error(`${fallback} (${response.status})`);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await apiFetch(path, init);
  if (!response.ok) throw await responseError(response, "Request failed");
  return (await response.json()) as T;
}

export async function loadStudentProfiles(): Promise<Student[]> {
  const rows = await request<BackendStudent[]>("/api/students");
  if (!Array.isArray(rows)) throw new Error("Invalid students API response.");
  return rows.map(fromBackend);
}

export async function deleteStudentProfile(studentId: string): Promise<void> {
  const response = await apiFetch(`/api/students/${encodeURIComponent(studentId)}`, {
    method: "DELETE",
  });
  if (!response.ok) throw await responseError(response, "Request failed");
}

export async function archiveStudentProfile(studentId: string): Promise<Student> {
  const response = await apiFetch(`/api/students/${encodeURIComponent(studentId)}/archive`, {
    method: "PATCH",
  });
  if (!response.ok) throw await responseError(response, "Request failed");
  return fromBackend((await response.json()) as BackendStudent);
}

export async function saveStudentProfile(student: Student): Promise<Student> {
  const numericId = /^\d+$/.test(student.id);
  const path = numericId ? `/api/students/${student.id}` : "/api/students";
  const response = await apiFetch(path, {
    method: numericId ? "PUT" : "POST",
    body: JSON.stringify(toBackend(student)),
  });
  if (!response.ok) throw await responseError(response, "Request failed");
  return fromBackend((await response.json()) as BackendStudent);
}

export async function loadStudentDocuments(studentId: string): Promise<StudentDocument[]> {
  return request<StudentDocument[]>(`/api/students/${encodeURIComponent(studentId)}/documents`);
}

export async function uploadStudentDocument(
  student: Student,
  kind: DocumentKind,
  file: File,
  _previous?: StudentDocument,
): Promise<StudentDocument> {
  const contentType = validateStudentFile(file);
  const form = new FormData();
  form.append("file", file);
  const response = await apiFetch(
    `/api/students/${encodeURIComponent(student.id)}/documents/${kind}`,
    { method: "POST", body: form },
  );
  if (!response.ok) throw await responseError(response, "Upload failed");
  const saved = (await response.json().catch(() => null)) as StudentDocument | null;
  if (saved && saved.kind && saved.file_name) return saved;
  return {
    id: Date.now(),
    student_id: student.id,
    kind,
    file_name: file.name,
    file_path: "",
    content_type: contentType,
    file_size: file.size,
    uploaded_at: new Date().toISOString(),
  };
}

export async function studentDocumentUrl(document: StudentDocument): Promise<string> {
  const response = await apiFetch(
    `/api/students/${encodeURIComponent(document.student_id)}/documents/${document.kind}/url`,
  );
  if (!response.ok) throw await responseError(response, "Unable to open document");
  const data = (await response.json()) as { url?: string };
  if (!data.url) throw new Error("Could not open this document. Please try again.");
  return data.url;
}
