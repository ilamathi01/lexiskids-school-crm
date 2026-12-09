// Staff records and payslips persisted in the backend. Salary/bank fields are only
// available to every signed-in user of the Staff module.
import { supabase } from "@/integrations/supabase/client";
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
  const { data: canManage, error: e1 } = await supabase.rpc("can_manage_staff");
  if (e1) throw new Error(e1.message);
  if (canManage) {
    const { data, error } = await supabase.from("staff_records").select("id, details").order("id");
    if (error) throw new Error(error.message);
    return {
      staff: (data ?? []).map((r) => normalizeStaff(r.id, r.details as Record<string, unknown>)),
      canManage: true,
    };
  }
  const { data, error } = await supabase.rpc("staff_directory");
  if (error) throw new Error(error.message);
  return {
    staff: ((data ?? []) as { id: string; details: Json }[]).map((r) =>
      normalizeStaff(r.id, r.details as Record<string, unknown>),
    ),
    canManage: false,
  };
}

export async function saveStaff(st: StaffRecord): Promise<void> {
  const { error, count } = await supabase
    .from("staff_records")
    .update(
      { details: st as unknown as Json, updated_at: new Date().toISOString() },
      { count: "exact" },
    )
    .eq("id", st.id);
  if (error) throw new Error(error.message);
  if (!count) throw new Error("You don't have permission to edit this staff record.");
}

export async function addStaff(st: StaffRecord): Promise<void> {
  const { error } = await supabase
    .from("staff_records")
    .insert({ id: st.id, details: st as unknown as Json });
  if (error)
    throw new Error(
      error.message.includes("duplicate") ? "That staff ID already exists." : error.message,
    );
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
  const { data, error } = await supabase.storage.from("staff-files").createSignedUrl(path, 600);
  if (error || !data) throw new Error(error?.message ?? "Could not open file.");
  return data.signedUrl;
}

export async function listPayslips(staffId: string): Promise<Payslip[]> {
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

// Temporary Staff Attendance Storage.
// Replace with Supabase integration when backend is ready.

const ATTENDANCE_KEY = "lexis-staff-attendance-v1";

export type AttendanceStatus = "Present" | "Absent" | "Leave" | "Late";

export type AttendanceMarks = Record<string, AttendanceStatus>;

type AttendanceStorage = Record<string, AttendanceMarks>;

function readAttendance(): AttendanceStorage {
  const raw = localStorage.getItem(ATTENDANCE_KEY);

  return raw ? JSON.parse(raw) : {};
}

// Load attendance for selected date.
export async function loadStaffAttendance(date: string): Promise<AttendanceMarks> {
  const records = readAttendance();

  return records[date] ?? {};
}

// Save or update attendance for selected date.
export async function saveStaffAttendance(date: string, marks: AttendanceMarks): Promise<void> {
  if (!date) {
    throw new Error("Please select a date.");
  }

  const records = readAttendance();

  records[date] = {
    ...records[date],
    ...marks,
  };

  localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(records));
}

export async function deleteStaff(id: string): Promise<void> {
  const { data: allowed, error: permissionError } = await supabase.rpc("can_manage_staff");

  if (permissionError || !allowed) {
    throw new Error("Permission denied.");
  }

  // Protect existing payslip history.
  const { count: payslipCount, error: payslipError } = await supabase
    .from("staff_payslips")
    .select("id", {
      count: "exact",
      head: true,
    })
    .eq("staff_id", id);

  if (payslipError) {
    throw new Error(payslipError.message);
  }

  if ((payslipCount ?? 0) > 0) {
    throw new Error("This staff has payslip history. Set the staff status to Inactive instead.");
  }

  const { error, count } = await supabase
    .from("staff_records")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  if (!count) {
    throw new Error("Staff not found or delete permission denied.");
  }
}
