export const classes = ["Play Group", "Pre-KG", "LKG", "UKG"] as const;
export type ClassName = (typeof classes)[number];

export type Student = {
  id: string;
  name: string;
  className: ClassName;
  dob: string;
  joined: string;
  parent: string;
  phone: string;
  whatsapp: string;
  emergency: string;
  emergencyContactName?: string;
  status: "Active" | "Left";
  documents: string[];
  activities: string[];
  daycare: boolean;
  parentId?: number | undefined;
  email?: string;
  address?: string;
  gender?: string;
  admissionNumber?: string;
  guardianRelationship?: string;
  notes?: string;
};

// Student records are loaded from the backend; never seed fake records in the app bundle.
export const initialStudents: Student[] = [];

export const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
