import type { Student } from "@/data/students";
import { apiRequest } from "@/api";

type StudentApiResponse = {
  id: number;
  studentName: string;
  className: Student["className"];
  dateOfBirth: string | null;
  joiningDate: string | null;
  status: Student["status"];
  parentId: number;
  parentName?: string;
  phone?: string;
  whatsappNumber?: string;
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
  parentId: number;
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
    parent: dto.parentName ?? "",
    phone: dto.phone ?? "",
    whatsapp: dto.whatsappNumber ?? "",
    emergency: dto.emergencyContact ?? "",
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
  if (!Number.isInteger(input.parentId) || input.parentId <= 0) {
    throw new Error("Please select a valid parent or guardian.");
  }

  return {
    studentName: input.name.trim(),
    className: input.className,
    dateOfBirth: apiDate(input.dob),
    joiningDate: apiDate(input.joined),
    status: input.status,
    parentId: input.parentId,
    emergencyContact: input.emergency,
    emergencyContactName: input.emergencyContactName ?? "",
    activities: input.activities,
    documents: input.documents,
    daycare: input.daycare,
  };
}

function toCreateInput(student: Student): StudentCreateInput {
  if (!student.parentId) {
    throw new Error(`Parent selection is required for ${student.name}.`);
  }

  return {
    name: student.name,
    className: student.className,
    dob: student.dob,
    joined: student.joined,
    parentId: student.parentId,
    emergency: student.emergency,
    status: student.status,
    documents: student.documents,
    activities: student.activities,
    daycare: student.daycare,
  };
}

export async function loadStudents(): Promise<Student[]> {
  const response = await apiRequest<StudentApiResponse[]>("/students", {
    method: "GET",
    token: getToken(),
  });

  return response.map(mapApiStudent);
}

export async function createStudent(input: StudentCreateInput): Promise<Student> {
  const response = await apiRequest<StudentApiResponse>("/students", {
    method: "POST",
    token: getToken(),
    body: JSON.stringify(toApiRequest(input)),
  });

  return mapApiStudent(response);
}

export async function updateStudent(id: string, input: StudentCreateInput): Promise<Student> {
  const response = await apiRequest<StudentApiResponse>(`/students/${encodeURIComponent(id)}`, {
    method: "PUT",
    token: getToken(),
    body: JSON.stringify(toApiRequest(input)),
  });

  return mapApiStudent(response);
}

export async function deleteStudent(id: string): Promise<void> {
  await apiRequest<void>(`/students/${encodeURIComponent(id)}`, {
    method: "DELETE",
    token: getToken(),
  });
}

export async function saveStudent(student: Student, isNew: boolean): Promise<Student> {
  const input = toCreateInput(student);
  return isNew ? createStudent(input) : updateStudent(student.id, input);
}
