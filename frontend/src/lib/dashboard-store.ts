import { supabase } from "@/integrations/supabase/client";
import type { CalendarEvent } from "@/lib/calendar-events";

export async function fetchActiveStudents(signal: AbortSignal): Promise<number> {
  const { count, error } = await supabase
    .from("student_profiles")
    .select("student_id", { count: "exact", head: true })
    .eq("details->>status", "Active")
    .abortSignal(signal);
  if (error) throw error;
  if (count === null) throw new Error("Student count unavailable");
  return count;
}

export async function fetchUpcomingEvents(
  today: string,
  signal: AbortSignal,
): Promise<CalendarEvent[]> {
  const { data, error } = await supabase
    .from("calendar_events")
    .select("id,title,start_date,end_date,time,category,description,location")
    .gte("start_date", today)
    .order("start_date")
    .order("time")
    .order("id")
    .limit(2)
    .abortSignal(signal);
  if (error) throw error;
  return (data ?? []) as CalendarEvent[];
}

// Temporary dashboard-only adapter. Read saved records, never seed sample data.
import type { Enquiry } from "@/data/enquiries";
import type { Expense } from "@/data/staff";
import type { AttendanceRecord } from "@/lib/attendance-store";
import { careTotals, carePayments, type CareData } from "@/lib/daycare-store";

function readSaved<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}
function rows<T>(key: string): T[] | null {
  const value = readSaved<T[]>(key);
  return Array.isArray(value) ? value : null;
}
import { readLedger, loadFeeStudents, pendingSchool, schoolShare } from "@/lib/fee-store";
import { reportToday } from "@/lib/report-period";
export async function fetchModuleSummary(today: string, signal: AbortSignal, owner: string) {
  const enquiries = rows<Enquiry>("lexis-enquiries-v1");
  const expenses = rows<Expense>("lexis-expenses-v1");
  const attendance = rows<AttendanceRecord>("playschool-attendance-records");
  const care = readSaved<CareData>("playschool-daycare-register");
  const month = today.slice(0, 7);
  const { data, error } = await supabase
    .from("student_profiles")
    .select("student_id")
    .eq("details->>status", "Active")
    .abortSignal(signal);
  const active = error || !data ? null : new Set(data.map((row) => row.student_id));
  const marks = new Map<string, AttendanceRecord>();
  for (const row of attendance ?? []) {
    if (row.date === today && active?.has(row.studentId)) marks.set(row.studentId, row);
  }
  const due = enquiries?.filter(
    (e) => e.stage !== "Lost" && !e.followUpDone && !!e.nextFollowUp && e.nextFollowUp <= today,
  );
  const validExpenses = expenses?.every(
    (e) => Number.isFinite(e.amount) && typeof e.date === "string",
  );
  const totals = care && Array.isArray(care.visits) ? careTotals(care.visits) : null;
  let finance = null;
  try {
    const ledger = readLedger(owner);
    const students = await loadFeeStudents(signal);
    const school = ledger.school.filter((p) => p.date <= today);
    const activities = ledger.activities.filter((p) => p.paidDate <= today);
    const feesCollected = school.reduce((n, p) => n + p.amount, 0);
    const extraCollected = activities.reduce((n, p) => n + schoolShare(p), 0);
    const careRows = care?.visits
      ?.flatMap(carePayments)
      .filter((p) => reportToday(new Date(p.paidAt)) <= today);
    const daycare = careRows?.reduce((n, p) => n + p.amount, 0);
    const income = daycare == null ? null : feesCollected + extraCollected + daycare;
    const monthIncome =
      careRows == null
        ? null
        : school.filter((p) => p.date.startsWith(month)).reduce((n, p) => n + p.amount, 0) +
          activities
            .filter((p) => p.paidDate.startsWith(month))
            .reduce((n, p) => n + schoolShare(p), 0) +
          careRows
            .filter((p) => reportToday(new Date(p.paidAt)).startsWith(month))
            .reduce((n, p) => n + p.amount, 0);
    finance = {
      feesCollected,
      extraCollected,
      pendingFees: pendingSchool(students, school),
      monthIncome,
      netIncome:
        income == null || !validExpenses
          ? null
          : income - expenses!.filter((e) => e.date <= today).reduce((n, e) => n + e.amount, 0),
      monthNet:
        monthIncome == null || !validExpenses
          ? null
          : monthIncome -
            expenses!
              .filter((e) => e.date.startsWith(month) && e.date <= today)
              .reduce((n, e) => n + e.amount, 0),
    };
  } catch {
    /* Preserve unrelated dashboard values when finance is unavailable. */
  }
  return {
    finance,
    newEnquiries: enquiries?.filter((e) => e.stage === "New Enquiry").length ?? null,
    admissions: enquiries?.filter((e) => e.stage === "Admission").length ?? null,
    followUps: due?.length ?? null,
    expenses: validExpenses ? expenses!.reduce((sum, e) => sum + e.amount, 0) : null,
    monthExpenses: validExpenses
      ? expenses!
          .filter((e) => e.date.startsWith(month) && e.date <= today)
          .reduce((sum, e) => sum + e.amount, 0)
      : null,
    present:
      attendance && active
        ? [...marks.values()].filter((r) => r.status === "Present" || r.status === "Late").length
        : null,
    daycareCollected: totals?.collected ?? null,
  };
}
