
import { initialStudents, type Student } from "@/data/students";
import { apiRequest } from "@/api";
import { hasLocalDemoSession } from "@/lib/local-demo";

const STORAGE_KEY = "playschool-students";

type StudentWithParent = Student & {
  parentId?: number;
};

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

    if (!saved) return initialStudents;

    const parsed: unknown = JSON.parse(saved);

    return Array.isArray(parsed)
      ? (parsed as Student[])
      : initialStudents;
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
    parentId: dto.parentId,
  } as Student;
}

function toApiRequest(input: StudentCreateInput) {
  if (!Number.isInteger(input.parentId) || input.parentId <= 0) {
    throw new Error("Please select a valid parent or guardian.");
  }

  return {
    studentName: input.name.trim(),
    className: input.className,
    dateOfBirth: input.dob,
    joiningDate: input.joined,
    status: input.status,
    parentId: input.parentId,
    emergencyContact: input.emergency,
    emergencyContactName: input.emergencyContactName ?? "",
    activities: input.activities,
    documents: input.documents,
    daycare: input.daycare,
  };
}

function toCreateInput(student: StudentWithParent): StudentCreateInput {
  if (!student.parentId) {
    throw new Error(
      `Parent selection is required for ${student.name}.`
    );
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
      parent: "",
      phone: "",
      whatsapp: "",
      emergency: input.emergency,
      status: input.status,
      documents: input.documents,
      activities: input.activities,
      daycare: input.daycare,
      parentId: input.parentId,
    } as Student;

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

export async function updateStudent(
  id: string,
  input: StudentCreateInput
): Promise<Student> {
  if (isDemoMode()) {
    const students = readDemoStudents();
    const index = students.findIndex((s) => s.id === id);

    if (index === -1) {
      throw new Error("Student not found.");
    }

    const updated = {
      ...students[index],
      name: input.name,
      className: input.className,
      dob: input.dob,
      joined: input.joined,
      emergency: input.emergency,
      status: input.status,
      documents: input.documents,
      activities: input.activities,
      daycare: input.daycare,
      parentId: input.parentId,
    } as Student;

    const next = [...students];
    next[index] = updated;
    writeDemoStudents(next);

    return updated;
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

export async function deleteStudent(id: string): Promise<void> {
  if (isDemoMode()) {
    const students = readDemoStudents();

    writeDemoStudents(
      students.filter((s) => s.id !== id)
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

/**
 * Compatibility function for existing callers.
 * In production, this reconciles the list through API CRUD operations.
 */
export async function saveStudents(
  nextStudents: Student[]
): Promise<void> {
  if (isDemoMode()) {
    writeDemoStudents(nextStudents);
    return;
  }

  const currentStudents = await loadStudents();
  const nextIds = new Set(nextStudents.map((s) => s.id));
  const currentIds = new Set(currentStudents.map((s) => s.id));

  for (const current of currentStudents) {
    if (!nextIds.has(current.id)) {
      await deleteStudent(current.id);
    }
  }

  for (const student of nextStudents) {
    const input = toCreateInput(student as StudentWithParent);

    if (currentIds.has(student.id)) {
      await updateStudent(student.id, input);
    } else {
      await createStudent(input);
    }
  }
}
