// Staff records, attendance, payslips and private files persisted by Spring Boot.
import { workingDays, type Staff } from "@/data/staff";
import { apiFetch, getSessionOwner, AUTH_CHANGED_EVENT } from "@/lib/session";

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

type BackendStaff = {
  id?: number | string;
  staffCode?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  role?: string | null;
  designation?: string | null;
  department?: string | null;
  address?: string | null;
  emergencyContact?: string | null;
  dateOfBirth?: string | null;
  joinDate?: string | null;
  gender?: string | null;
  qualification?: string | null;
  photoPath?: string | null;
  documentsJson?: string | null;
  allowances?: number | string | null;
  bonus?: number | string | null;
  advance?: number | string | null;
  leaveDeduction?: number | string | null;
  otherDeduction?: number | string | null;
  bankName?: string | null;
  bankAccount?: string | null;
  ifsc?: string | null;
  notes?: string | null;
  monthlySalary?: number | string | null;
  active?: number | null;
};

type BackendPayslip = {
  id?: string;
  staff_id?: number | string;
  month?: string;
  revision?: number;
  snapshot?: PayslipSnapshot;
  correction_reason?: string | null;
  created_at?: string;
};

const n = (value: unknown) => (typeof value === "number" && isFinite(value) ? value : Number(value) || 0);
const s = (value: unknown) => (typeof value === "string" ? value : "");

function toIsoDate(value: string): string | null {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parts = trimmed.split("/");
  if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
    return `${parts[2].padStart(4, "0")}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
  }
  return null;
}

function toDisplayDate(value: string): string {
  const iso = toIsoDate(value);
  if (!iso) return value;
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

function parseDocuments(value: string | null | undefined): StaffDoc[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is StaffDoc => !!item && typeof item === "object" && "path" in item)
      .map((item) => ({ name: s(item.name), path: s(item.path) }));
  } catch {
    return [];
  }
}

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

function fromBackend(row: BackendStaff): StaffRecord {
  return normalizeStaff(String(row.id ?? ""), {
    name: row.name,
    role: row.role || row.designation,
    phone: row.phone,
    joined: toDisplayDate(s(row.joinDate)),
    status: row.active === 0 ? "Inactive" : "Active",
    basic: row.monthlySalary,
    allowances: row.allowances,
    bonus: row.bonus,
    advance: row.advance,
    leaveDeduction: row.leaveDeduction,
    otherDeduction: row.otherDeduction,
    email: row.email,
    address: row.address,
    dob: toDisplayDate(s(row.dateOfBirth)),
    gender: row.gender,
    department: row.department,
    qualification: row.qualification,
    emergencyContact: row.emergencyContact,
    bankName: row.bankName,
    bankAccount: row.bankAccount,
    ifsc: row.ifsc,
    notes: row.notes,
    photoPath: row.photoPath,
    documents: parseDocuments(row.documentsJson),
    employeeId: row.staffCode || String(row.id ?? ""),
  });
}

function toBackend(st: StaffRecord) {
  return {
    staffCode: st.employeeId || st.id,
    name: st.name,
    email: st.email || null,
    phone: st.phone,
    role: st.role,
    designation: st.role,
    department: st.department || null,
    address: st.address || null,
    emergencyContact: st.emergencyContact || null,
    dateOfBirth: toIsoDate(st.dob),
    joinDate: toIsoDate(st.joined),
    gender: st.gender || null,
    qualification: st.qualification || null,
    photoPath: st.photoPath || null,
    documentsJson: JSON.stringify(st.documents ?? []),
    allowances: st.allowances,
    bonus: st.bonus,
    advance: st.advance,
    leaveDeduction: st.leaveDeduction,
    otherDeduction: st.otherDeduction,
    bankName: st.bankName || null,
    bankAccount: st.bankAccount || null,
    ifsc: st.ifsc || null,
    notes: st.notes || null,
    monthlySalary: st.basic,
    active: st.status === "Active" ? 1 : 0,
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await apiFetch(path, init);
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return (await response.json()) as T;
}

export async function loadStaff(): Promise<{ staff: StaffRecord[]; canManage: boolean }> {
  const response = await apiFetch("/api/staff");
  if (response.status === 403 || response.status === 401) {
    return { staff: [], canManage: false };
  }
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  const rows = (await response.json()) as BackendStaff[];
  return { staff: rows.map(fromBackend), canManage: true };
}

export async function saveStaff(st: StaffRecord): Promise<void> {
  const id = Number(st.id);
  if (!Number.isFinite(id)) throw new Error("Staff record is not saved on the server yet.");
  await request(`/api/staff/${id}`, { method: "PUT", body: JSON.stringify(toBackend(st)) });
}

export async function addStaff(st: StaffRecord): Promise<void> {
  await request("/api/staff", { method: "POST", body: JSON.stringify(toBackend(st)) });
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

export async function uploadStaffFile(staffId: string, file: File): Promise<string> {
  if (file.size > 10 * 1024 * 1024) throw new Error("File must be 10 MB or smaller.");
  const form = new FormData();
  form.append("file", file);
  const photo = file.type.startsWith("image/");
  const data = await request<{ id?: string }>(`/api/staff/files?photo=${photo}`, {
    method: "POST",
    body: form,
  });
  if (!data.id) throw new Error("Upload failed.");
  void staffId;
  return data.id;
}

export async function staffFileUrl(path: string): Promise<string> {
  const data = await request<{ url?: string }>(
    `/api/staff/files/${encodeURIComponent(path)}/url`,
  );
  if (!data.url) throw new Error("Could not open file.");
  return data.url;
}

export async function listPayslips(staffId: string): Promise<Payslip[]> {
  const rows = await request<BackendPayslip[]>(
    `/api/staff/${encodeURIComponent(staffId)}/payslips`,
  );
  return rows.map((row) => ({
    id: s(row.id),
    staff_id: String(row.staff_id ?? ""),
    month: s(row.month),
    revision: n(row.revision),
    snapshot: row.snapshot as PayslipSnapshot,
    correction_reason: s(row.correction_reason),
    created_at: s(row.created_at),
  }));
}

export async function createPayslip(
  snapshot: PayslipSnapshot,
  existingRevision: number,
  reason: string,
): Promise<Payslip> {
  const staffId = Number(snapshot.staff.id);
  if (!Number.isFinite(staffId)) throw new Error("Staff record is not saved on the server yet.");
  const row = await request<BackendPayslip>(
    `/api/staff/${staffId}/payslips`,
    {
      method: "POST",
      body: JSON.stringify({
        snapshot,
        existingRevision,
        reason: reason.trim(),
      }),
    },
  );
  return {
    id: s(row.id),
    staff_id: String(row.staff_id ?? staffId),
    month: s(row.month),
    revision: n(row.revision),
    snapshot: row.snapshot as PayslipSnapshot,
    correction_reason: s(row.correction_reason),
    created_at: s(row.created_at),
  };
}

const ATTENDANCE_KEY = "lexis-staff-attendance-v1";

export type AttendanceStatus = "Present" | "Absent" | "Leave" | "Late";
export type AttendanceMarks = Record<string, AttendanceStatus>;
type AttendanceStorage = Record<string, AttendanceMarks>;

function readAttendance(): AttendanceStorage {
  const raw = localStorage.getItem(ATTENDANCE_KEY);
  return raw ? (JSON.parse(raw) as AttendanceStorage) : {};
}

function backendStatus(status: string): AttendanceStatus | null {
  const value = status.trim().toLowerCase();
  const match = (["Present", "Absent", "Leave", "Late"] as const).find(
    (item) => item.toLowerCase() === value,
  );
  return match ?? null;
}

export async function loadStaffAttendance(date: string): Promise<AttendanceMarks> {
  const rows = await request<{ staffId?: number; status?: string }[]>(
    `/api/staff/attendance-register?date=${encodeURIComponent(date)}`,
  );
  const marks: AttendanceMarks = {};
  for (const row of rows) {
    const status = backendStatus(s(row.status));
    if (row.staffId !== undefined && status) marks[String(row.staffId)] = status;
  }
  if (Object.keys(marks).length) return marks;

  const local = readAttendance()[date] ?? {};
  return local;
}

export async function saveStaffAttendance(date: string, marks: AttendanceMarks): Promise<void> {
  if (!date) throw new Error("Please select a date.");
  const records = Object.entries(marks)
    .map(([id, status]) => ({ staffId: Number(id), status: String(status).toUpperCase() }))
    .filter((row) => Number.isFinite(row.staffId) && row.staffId > 0);
  if (!records.length) return;
  const response = await apiFetch("/api/staff/attendance-register", {
    method: "POST",
    body: JSON.stringify({ date, records }),
  });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);

  const stored = readAttendance();
  stored[date] = { ...stored[date], ...marks };
  localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(stored));
}

export async function deleteStaff(id: string): Promise<void> {
  const response = await apiFetch(`/api/staff/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
}

export { getSessionOwner, AUTH_CHANGED_EVENT };
