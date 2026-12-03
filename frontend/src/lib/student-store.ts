import type { Student } from "@/data/students";
import { apiRequest } from "@/api";

type StudentApiResponse = {
  id: number;
  studentName: string;
  className: Student["className"];
  dateOfBirth: string | null;
  joiningDate: string | null;
  gender?: string | null;
  admissionNumber?: string | null;
  guardianRelationship?: string | null;
  notes?: string | null;
  status: Student["status"];
  parentId: number;
  parentName?: string;
  phone?: string;
  whatsappNumber?: string;
  parentEmail?: string;
  parentAddress?: string;
  emergencyContact?: string;
  emergencyContactName?: string;
  activities?: string[];
  documents?: string[];
  daycare?: boolean;
};

export type StudentCreateInput = {
  name: string;
  className: Student["className"];
  dob: string;
  joined: string;
  gender?: string;
  admissionNumber?: string;
  guardianRelationship?: string;
  notes?: string;
  parentId?: number | undefined;
  parentDetails?:
    | {
        name: string;
        phone: string;
        whatsappNumber: string;
        email: string;
        address: string;
      }
    | undefined;
  emergency: string;
  emergencyContactName?: string;
  status: Student["status"];
  documents: string[];
  activities: string[];
  daycare: boolean;
};

function getToken(): string | undefined {
  if (typeof window === "undefined") return undefined;

  return sessionStorage.getItem("schoolCrmToken") ?? undefined;
}

function mapApiStudent(dto: StudentApiResponse): Student {
  return {
    id: String(dto.id),
    name: dto.studentName,
    className: dto.className,
    dob: dto.dateOfBirth ?? "",
    joined: dto.joiningDate ?? "",
    gender: dto.gender ?? "",
    admissionNumber: dto.admissionNumber ?? "",
    guardianRelationship: dto.guardianRelationship ?? "",
    notes: dto.notes ?? "",
    parent: dto.parentName ?? "",
    phone: dto.phone ?? "",
    whatsapp: dto.whatsappNumber ?? "",
    email: dto.parentEmail ?? "",
    address: dto.parentAddress ?? "",
    emergency: dto.emergencyContact ?? "",
    emergencyContactName: dto.emergencyContactName ?? "",
    status: dto.status,
    documents: dto.documents ?? [],
    activities: dto.activities ?? [],
    daycare: dto.daycare ?? false,
    parentId: dto.parentId,
  };
}

function apiDate(value: string): string | null {
  if (!value || value === "—") return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return value.split("/").reverse().join("-");
  throw new Error("Please enter a valid date.");
}

function toApiRequest(input: StudentCreateInput) {
  if (input.parentId !== undefined && (!Number.isInteger(input.parentId) || input.parentId <= 0)) {
    throw new Error("Please select a valid parent.");
  }
  if ((input.parentId === undefined) === (input.parentDetails === undefined)) {
    throw new Error("Provide either an existing parent or parent details.");
  }
  if (input.parentDetails && !input.parentDetails.name.trim()) {
    throw new Error("Parent name is required.");
  }

  return {
    studentName: input.name.trim(),
    className: input.className,
    dateOfBirth: apiDate(input.dob),
    joiningDate: apiDate(input.joined),
    gender: input.gender,
    admissionNumber: input.admissionNumber,
    guardianRelationship: input.guardianRelationship,
    notes: input.notes,
    status: input.status,
    parentId: input.parentId,
    parentDetails: input.parentDetails,
    emergencyContact: input.emergency,
    emergencyContactName: input.emergencyContactName ?? "",
    activities: input.activities,
    documents: input.documents,
    daycare: input.daycare,
  };
}

function toCreateInput(student: Student, isNew: boolean): StudentCreateInput {
  if (!isNew && !student.parentId) {
    throw new Error("Please select an existing parent for this student.");
  }

  return {
    name: student.name,
    className: student.className,
    dob: student.dob,
    joined: student.joined,
    gender: student.gender ?? "",
    admissionNumber: student.admissionNumber ?? "",
    guardianRelationship: student.guardianRelationship ?? "",
    notes: student.notes ?? "",
    parentId: student.parentId,
    parentDetails:
      student.parentId === undefined && isNew
        ? {
            name: student.parent.trim(),
            phone: student.phone.trim(),
            whatsappNumber: student.whatsapp.trim(),
            email: (student.email ?? "").trim(),
            address: (student.address ?? "").trim(),
          }
        : undefined,
    emergency: student.emergency,
    emergencyContactName: student.emergencyContactName,
    status: student.status,
    documents: student.documents,
    activities: student.activities,
    daycare: student.daycare,
  };
}

export async function loadStudents(): Promise<Student[]> {
  const token = getToken();
  const response = await apiRequest<StudentApiResponse[]>("/students", {
    method: "GET",
    ...(token ? { token } : {}),
  });

  return response.map(mapApiStudent);
}

export async function createStudent(input: StudentCreateInput): Promise<Student> {
  const token = getToken();
  const response = await apiRequest<StudentApiResponse>("/students", {
    method: "POST",
    ...(token ? { token } : {}),
    body: JSON.stringify(toApiRequest(input)),
  });

  return mapApiStudent(response);
}

export async function updateStudent(id: string, input: StudentCreateInput): Promise<Student> {
  if (input.parentId === undefined || input.parentDetails !== undefined) {
    throw new Error("Please select an existing parent for this student.");
  }
  const token = getToken();
  const response = await apiRequest<StudentApiResponse>(`/students/${encodeURIComponent(id)}`, {
    method: "PUT",
    ...(token ? { token } : {}),
    body: JSON.stringify(toApiRequest(input)),
  });

  return mapApiStudent(response);
}

export async function deleteStudent(id: string): Promise<void> {
  const token = getToken();
  await apiRequest<void>(`/students/${encodeURIComponent(id)}`, {
    method: "DELETE",
    ...(token ? { token } : {}),
  });
}

export async function archiveStudent(id: string): Promise<Student> {
  const token = getToken();
  const response = await apiRequest<StudentApiResponse>(
    `/students/${encodeURIComponent(id)}/archive`,
    { method: "PATCH", ...(token ? { token } : {}) },
  );
  return mapApiStudent(response);
}

export async function saveStudent(student: Student, isNew: boolean): Promise<Student> {
  const input = toCreateInput(student, isNew);
  return isNew ? createStudent(input) : updateStudent(student.id, input);
}
