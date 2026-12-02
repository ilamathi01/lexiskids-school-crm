// Staff records are loaded from authenticated backend APIs. Sensitive fields are Admin-only.
import { apiRequest } from "@/api";
import type { Json } from "@/integrations/supabase/types";
import { workingDays, type Staff } from "@/data/staff";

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
  active: number;
};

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

export async function uploadStaffFile(staffId: string, file: File): Promise<string> {
  if (file.size > 10 * 1024 * 1024) throw new Error("File must be 10 MB or smaller.");
  const { supabase } = await import("@/integrations/supabase/client");
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Please sign in again.");
  const path = `${u.user.id}/${staffId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const { error } = await supabase.storage
    .from("staff-files")
    .upload(path, file, { upsert: false, ...(file.type ? { contentType: file.type } : {}) });
  if (error) throw new Error(error.message);
  return path;
}

export async function staffFileUrl(path: string): Promise<string> {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data, error } = await supabase.storage.from("staff-files").createSignedUrl(path, 600);
  if (error || !data) throw new Error(error?.message ?? "Could not open file.");
  return data.signedUrl;
}

export async function listPayslips(staffId: string): Promise<Payslip[]> {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data, error } = await supabase
    .from("staff_payslips")
    .select("*")
    .eq("staff_id", staffId)
    .order("month", { ascending: false })
    .order("revision", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Payslip[];
}

/** Creates the first payslip for a month, or a numbered correction when one already exists. */
export async function createPayslip(
  snapshot: PayslipSnapshot,
  existingRevision: number,
  reason: string,
): Promise<Payslip> {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data, error } = await supabase
    .from("staff_payslips")
    .insert({
      staff_id: snapshot.staff.id,
      month: snapshot.month,
      revision: existingRevision + 1,
      snapshot: snapshot as unknown as Json,
      correction_reason: reason.trim(),
    })
    .select()
    .single();
  if (error)
    throw new Error(
      error.message.includes("duplicate")
        ? "A payslip already exists for this month. Use correction."
        : error.message,
    );
  return data as unknown as Payslip;
}
