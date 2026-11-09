
import { initialStudents, type Student } from "@/data/students";
import { apiRequest } from "@/api";
import { hasLocalDemoSession } from "@/lib/local-demo";

const STORAGE_KEY = "playschool-students";

type StudentApiResponse = {
  id: number;
  studentName: string;
  className: Student["className"];
  dateOfBirth: string;
  joiningDate: string;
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
  parent: string;
  phone: string;
  whatsapp: string;
  emergency: string;
  emergencyContactName?: string;
  status: Student["status"];
  documents: string[];
  activities: string[];
  daycare: boolean;
};

function isDemoMode(): boolean {
  return (
    typeof window !== "undefined" &&
    hasLocalDemoSession()
  );
}

function getToken(): string | undefined {
  if (typeof window === "undefined") return undefined;

  return sessionStorage.getItem("schoolCrmToken") ?? undefined;
}

function readDemoStudents(): Student[] {
  if (typeof window === "undefined") {
    return initialStudents;
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return initialStudents;
    }

    const parsed: unknown = JSON.parse(saved);

    return Array.isArray(parsed) ? parsed as Student[] : initialStudents;
  } catch {
    return initialStudents;
  }
}

function writeDemoStudents(students: Student[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

function mapApiStudent(dto: StudentApiResponse): Student {
  return {
    id: String(dto.id),
    name: dto.studentName,
    className: dto.className,
    dob: dto.dateOfBirth,
    joined: dto.joiningDate,
    parent: dto.parentName ?? "",
    phone: dto.phone ?? "",
    whatsapp: dto.whatsappNumber ?? "",
    emergency: dto.emergencyContact ?? "",
    status: dto.status,
    documents: dto.documents ?? [],
    activities: dto.activities ?? [],
    daycare: dto.daycare ?? false,
  };
}

function toApiRequest(student: StudentCreateInput) {
  return {
    studentName: student.name,
    className: student.className,
    dateOfBirth: student.dob,
    joiningDate: student.joined,
    status: student.status,
    parentId: student.parentId,
    emergencyContact: student.emergency,
    emergencyContactName: student.emergencyContactName ?? "",
    activities: student.activities,
    documents: student.documents,
    daycare: student.daycare,
  };
}

/**
 * Load students.
 * Demo mode reads localStorage.
 * Normal mode reads the backend API.
 */
export async function loadStudents(): Promise<Student[]> {
  if (isDemoMode()) {
    return readDemoStudents();
  }

  const response = await apiRequest<StudentApiResponse[]>(
    "/students",
    {
      method: "GET",
      token: getToken(),
    }
  );

  return response.map(mapApiStudent);
}

/**
 * Create one student.
 * The backend generates the student ID in normal mode.
 */
export async function createStudent(
  input: StudentCreateInput
): Promise<Student> {
  if (isDemoMode()) {
    const students = readDemoStudents();

    const newStudent: Student = {
      id: `DEMO-${crypto.randomUUID()}`,
      name: input.name,
      className: input.className,
      dob: input.dob,
      joined: input.joined,
      parent: input.parent,
      phone: input.phone,
      whatsapp: input.whatsapp,
      emergency: input.emergency,
      status: input.status,
      documents: input.documents,
      activities: input.activities,
      daycare: input.daycare,
    };

    writeDemoStudents([...students, newStudent]);

    return newStudent;
  }

  const response = await apiRequest<StudentApiResponse>(
    "/students",
    {
      method: "POST",
      token: getToken(),
      body: JSON.stringify(toApiRequest(input)),
    }
  );

  return mapApiStudent(response);
}

/**
 * Update an existing student.
 */
export async function updateStudent(
  id: string,
  input: StudentCreateInput
): Promise<Student> {
  if (isDemoMode()) {
    const students = readDemoStudents();

    const index = students.findIndex((student) => student.id === id);

    if (index === -1) {
      throw new Error("Student not found.");
    }

    const updatedStudent: Student = {
      ...students[index],
      name: input.name,
      className: input.className,
      dob: input.dob,
      joined: input.joined,
      parent: input.parent,
      phone: input.phone,
      whatsapp: input.whatsapp,
      emergency: input.emergency,
      status: input.status,
      documents: input.documents,
      activities: input.activities,
      daycare: input.daycare,
    };

    const next = [...students];
    next[index] = updatedStudent;

    writeDemoStudents(next);

    return updatedStudent;
  }

  const response = await apiRequest<StudentApiResponse>(
    `/students/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      token: getToken(),
      body: JSON.stringify(toApiRequest(input)),
    }
  );

  return mapApiStudent(response);
}

/**
 * Delete a student.
 */
export async function deleteStudent(id: string): Promise<void> {
  if (isDemoMode()) {
    const students = readDemoStudents();

    writeDemoStudents(
      students.filter((student) => student.id !== id)
    );

    return;
  }

  await apiRequest<void>(
    `/students/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      token: getToken(),
    }
  );
}
