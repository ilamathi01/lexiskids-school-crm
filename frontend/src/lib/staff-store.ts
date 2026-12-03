// Staff records are loaded from authenticated backend APIs. Sensitive fields are Admin-only.
import { apiRequest } from "@/api";
import { workingDays, type Staff } from "@/data/staff";
import { staffStatuses } from "@/data/staff";

export type StaffAttendanceStatus = (typeof staffStatuses)[number];
type StaffAttendanceApiRecord = { staffId: number; status: string };

export async function loadStaffAttendance(
  date: string,
): Promise<Record<string, StaffAttendanceStatus>> {
  const rows = await apiRequest<StaffAttendanceApiRecord[]>(
    `/staff/attendance-register?date=${encodeURIComponent(date)}`,
  );
  return Object.fromEntries(
    rows.map((row) => {
      const status = staffStatuses.find(
        (value) => value.toUpperCase() === row.status.toUpperCase(),
      );
      if (!status) throw new Error("Invalid saved staff attendance status.");
      return [String(row.staffId), status];
    }),
  );
}

export async function saveStaffAttendance(
  date: string,
  marks: Record<string, StaffAttendanceStatus>,
): Promise<void> {
  const records = Object.entries(marks).map(([id, status]) => {
    const staffId = Number(id);
    if (!Number.isSafeInteger(staffId) || staffId <= 0) throw new Error("Invalid staff ID.");
    return { staffId, status };
  });
  await apiRequest<void>("/staff/attendance-register", {
    method: "POST",
    body: JSON.stringify({ date, records }),
  });
}

export type StaffDoc = { name: string; path: string };
export type StaffRecord = Staff & {
  email: string;
  address: string;
  dob: string;
  gender: string;
  department: string;
  qualification: string;
  emergencyContact: string;
  allowances: number;
  leaveDeduction: number;
  otherDeduction: number;
  bankName: string;
  bankAccount: string;
  ifsc: string;
  paymentDate: string;
  paymentMethod: string;
  photoPath: string;
  documents: StaffDoc[];
  notes: string;
  employeeId: string;
  employmentType: string;
};

export type SalaryParts = {
  basic: number;
  allowances: number;
  bonus: number;
  attendanceDeduction: number;
  leaveDeduction: number;
  otherDeduction: number;
  advance: number;
};
export type PayslipSnapshot = {
  month: string;
  paymentDate: string;
  paymentMode: string;
  staff: {
    id: string;
    employeeId?: string;
    name: string;
    role: string;
    department: string;
    joined: string;
  };
  salary: SalaryParts;
  gross: number;
  totalDeductions: number;
  net: number;
};
export type Payslip = {
  id: string;
  staff_id: string;
  month: string;
  revision: number;
  snapshot: PayslipSnapshot;
  correction_reason: string;
  created_at: string;
};

const n = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : 0);
const s = (v: unknown) => (typeof v === "string" ? v : "");

export function normalizeStaff(id: string, raw: Record<string, unknown>): StaffRecord {
  const d = raw as { [K in keyof StaffRecord]?: unknown };
  return {
    id,
    name: s(d.name),
    role: s(d.role),
    phone: s(d.phone),
    joined: s(d.joined),
    status: d.status === "Inactive" ? "Inactive" : "Active",
    basic: n(d.basic),
    present: n(d.present),
    absent: n(d.absent),
    leave: n(d.leave),
    late: n(d.late),
    advance: n(d.advance),
    bonus: n(d.bonus),
    paid: d.paid === true,
    leaves: Array.isArray(d.leaves) ? (d.leaves as Staff["leaves"]) : [],
    email: s(d.email),
    address: s(d.address),
    dob: s(d.dob),
    gender: s(d.gender),
    department: s(d.department),
    qualification: s(d.qualification),
    emergencyContact: s(d.emergencyContact),
    allowances: n(d.allowances),
    leaveDeduction: n(d.leaveDeduction),
    otherDeduction: n(d.otherDeduction),
    bankName: s(d.bankName),
    bankAccount: s(d.bankAccount),
    ifsc: s(d.ifsc),
    paymentDate: s(d.paymentDate),
    paymentMethod: s(d.paymentMethod),
    photoPath: s(d.photoPath),
    documents: Array.isArray(d.documents) ? (d.documents as StaffDoc[]) : [],
    notes: s(d.notes),
    employeeId: s(d.employeeId) || id,
    employmentType: s(d.employmentType),
  };
}

type StaffApiRecord = {
  id: number;
  staffCode: string;
  name: string;
  email?: string | null;
  phone: string;
  role?: string | null;
  designation?: string | null;
  department?: string | null;
  address?: string | null;
  emergencyContact?: string | null;
  dateOfBirth?: string | null;
  joinDate?: string | null;
  employmentType?: string | null;
  monthlySalary?: number | null;
  photoPath?: string | null;
  documentsJson?: string | null;
  gender?: string | null;
  qualification?: string | null;
  allowances?: number | null;
  bonus?: number | null;
  advance?: number | null;
  leaveDeduction?: number | null;
  otherDeduction?: number | null;
  bankName?: string | null;
  bankAccount?: string | null;
  ifsc?: string | null;
  notes?: string | null;
  active: number;
};

function parseDocuments(value: string | null | undefined): StaffDoc[] {
  if (!value) return [];
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) throw new Error("Invalid staff document data.");
  return parsed.map((item: unknown) => {
    if (
      typeof item !== "object" ||
      item === null ||
      !("name" in item) ||
      !("path" in item) ||
      typeof item.name !== "string" ||
      typeof item.path !== "string"
    ) {
      throw new Error("Invalid staff document data.");
    }
    return { name: item.name, path: item.path };
  });
}

function mapApiStaff(row: StaffApiRecord): StaffRecord {
  return normalizeStaff(String(row.id), {
    name: row.name,
    role: row.designation || row.role || "",
    phone: row.phone,
    joined: row.joinDate ?? "",
    status: row.active === 1 ? "Active" : "Inactive",
    basic: row.monthlySalary ?? 0,
    email: row.email ?? "",
    address: row.address ?? "",
    dob: row.dateOfBirth ?? "",
    department: row.department ?? "",
    emergencyContact: row.emergencyContact ?? "",
    employeeId: row.staffCode,
    employmentType: row.employmentType ?? "",
    photoPath: row.photoPath ?? "",
    documents: parseDocuments(row.documentsJson),
    gender: row.gender ?? "",
    qualification: row.qualification ?? "",
    allowances: row.allowances ?? 0,
    bonus: row.bonus ?? 0,
    advance: row.advance ?? 0,
    leaveDeduction: row.leaveDeduction ?? 0,
    otherDeduction: row.otherDeduction ?? 0,
    bankName: row.bankName ?? "",
    bankAccount: row.bankAccount ?? "",
    ifsc: row.ifsc ?? "",
    notes: row.notes ?? "",
  });
}

function staffPayload(staff: StaffRecord) {
  return {
    staffCode: staff.employeeId.trim(),
    name: staff.name.trim(),
    email: staff.email.trim() || null,
    phone: staff.phone.trim(),
    role: staff.role.trim(),
    designation: staff.role.trim(),
    department: staff.department.trim() || null,
    address: staff.address.trim() || null,
    emergencyContact: staff.emergencyContact.trim() || null,
    dateOfBirth: staff.dob || null,
    joinDate: staff.joined || null,
    employmentType: staff.employmentType || null,
    monthlySalary: staff.basic,
    photoPath: staff.photoPath || null,
    documentsJson: JSON.stringify(staff.documents),
    gender: staff.gender,
    qualification: staff.qualification,
    allowances: staff.allowances,
    bonus: staff.bonus,
    advance: staff.advance,
    leaveDeduction: staff.leaveDeduction,
    otherDeduction: staff.otherDeduction,
    bankName: staff.bankName,
    bankAccount: staff.bankAccount,
    ifsc: staff.ifsc,
    notes: staff.notes,
    active: staff.status === "Active" ? 1 : 0,
  };
}

export function payslipTotals(p: SalaryParts) {
  const gross = p.basic + p.allowances + p.bonus;
  const totalDeductions = p.attendanceDeduction + p.leaveDeduction + p.otherDeduction + p.advance;
  return { gross, totalDeductions, net: gross - totalDeductions };
}

export function defaultSalaryParts(st: StaffRecord): SalaryParts {
  return {
    basic: st.basic,
    allowances: st.allowances,
    bonus: st.bonus,
    attendanceDeduction: Math.round((st.basic / workingDays) * st.absent),
    leaveDeduction: st.leaveDeduction,
    otherDeduction: st.otherDeduction,
    advance: st.advance,
  };
}

export async function loadStaff(): Promise<{ staff: StaffRecord[]; canManage: boolean }> {
  const rows = await apiRequest<StaffApiRecord[]>("/staff");
  return { staff: rows.map(mapApiStaff), canManage: true };
}

export async function saveStaff(st: StaffRecord): Promise<StaffRecord> {
  const id = Number(st.id);
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error("Staff record has an invalid ID.");
  const row = await apiRequest<StaffApiRecord>(`/staff/${id}`, {
    method: "PUT",
    body: JSON.stringify(staffPayload(st)),
  });
  return mapApiStaff(row);
}

export async function addStaff(st: StaffRecord): Promise<StaffRecord> {
  const row = await apiRequest<StaffApiRecord>("/staff", {
    method: "POST",
    body: JSON.stringify(staffPayload(st)),
  });
  return mapApiStaff(row);
}

export async function deleteStaff(id: string): Promise<void> {
  const staffId = Number(id);
  if (!Number.isSafeInteger(staffId) || staffId <= 0)
    throw new Error("Staff record has an invalid ID.");
  await apiRequest<void>(`/staff/${staffId}`, { method: "DELETE" });
}

export function newStaff(existing: StaffRecord[]): StaffRecord {
  const next = Math.max(0, ...existing.map((x) => Number(x.id.replace(/\D/g, "")) || 0)) + 1;
  return normalizeStaff(`T${next}`, {
    status: "Active",
    joined: new Date().toISOString().slice(0, 10),
    leaves: [],
    documents: [],
  });
}

export async function uploadStaffFile(file: File, photo: boolean): Promise<string> {
  if (file.size <= 0 || file.size > 10 * 1024 * 1024)
    throw new Error("File must be non-empty and 10 MB or smaller.");
  const form = new FormData();
  form.append("file", file);
  const result = await apiRequest<{ id: string }>(`/staff/files?photo=${photo}`, {
    method: "POST",
    body: form,
  });
  return result.id;
}

export async function staffFileUrl(path: string): Promise<string> {
  const result = await apiRequest<{ url: string }>(`/staff/files/${encodeURIComponent(path)}/url`);
  return result.url;
}

export async function listPayslips(staffId: string): Promise<Payslip[]> {
  return apiRequest<Payslip[]>(`/staff/${encodeURIComponent(staffId)}/payslips`);
}

/** Creates the first payslip for a month, or a numbered correction when one already exists. */
export async function createPayslip(
  snapshot: PayslipSnapshot,
  existingRevision: number,
  reason: string,
): Promise<Payslip> {
  return apiRequest<Payslip>(`/staff/${encodeURIComponent(snapshot.staff.id)}/payslips`, {
    method: "POST",
    body: JSON.stringify({ snapshot, existingRevision, reason: reason.trim() }),
  });
}
