import type { CalendarEvent, EventCategory } from "@/lib/calendar-events";
import { eventCategories } from "@/lib/calendar-events";
import { apiFetch } from "@/lib/session";

async function json<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await apiFetch(path, { signal });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return (await response.json()) as T;
}

type BackendStudent = {
  id?: number | string;
  status?: string | null;
  studentName?: string | null;
  className?: string | null;
};
type BackendCalendarEvent = {
  id?: number | string;
  title?: string | null;
  eventDate?: string | null;
  endDate?: string | null;
  eventTime?: string | null;
  eventType?: string | null;
  description?: string | null;
  location?: string | null;
};
type BackendSummary = {
  totalStudents?: number | null;
  totalEnquiries?: number | null;
  totalFeeRecords?: number | null;
  totalPendingFees?: number | string | null;
  monthlyFeeCollections?: number | string | null;
  monthlyExpenses?: number | string | null;
  monthlyBalance?: number | string | null;
};

function toCalendarEvent(row: BackendCalendarEvent): CalendarEvent {
  const category = row.eventType;
  return {
    id: String(row.id ?? ""),
    title: row.title ?? "Untitled event",
    start_date: String(row.eventDate ?? "").slice(0, 10),
    end_date: row.endDate ? String(row.endDate).slice(0, 10) : null,
    time: String(row.eventTime ?? "").slice(0, 5),
    category: eventCategories.includes(category as EventCategory)
      ? (category as EventCategory)
      : "Events",
    description: row.description ?? "",
    location: row.location ?? "",
  };
}

export async function fetchActiveStudents(signal: AbortSignal): Promise<number> {
  const students = await json<BackendStudent[]>("/api/students", signal);
  return students.filter((student) => student.status === "Active").length;
}

export async function fetchUpcomingEvents(
  today: string,
  signal: AbortSignal,
): Promise<CalendarEvent[]> {
  const events = await json<BackendCalendarEvent[]>("/api/calendar", signal);
  return events
    .map(toCalendarEvent)
    .filter((event) => event.start_date >= today)
    .sort((a, b) => (a.start_date + a.time).localeCompare(b.start_date + b.time))
    .slice(0, 2);
}

// Every figure is derived from the same sources the individual modules use,
// so the dashboard cannot disagree with the records shown on those screens.
import { balanceOf } from "@/data/fees";
import { loadAttendance, type AttendanceRecord } from "@/lib/attendance-store";
import { careTotals, loadCareData } from "@/lib/daycare-store";
import { loadEnquiries } from "@/lib/enquiry-store";
import { loadExpenses } from "@/lib/expense-store";
import {
  buildFees,
  readLedger,
  schoolShare,
  demoLedgerOwner,
  type FeeLedger,
} from "@/lib/fee-store";
import { loadStudents } from "@/lib/student-store";

function safeLedger(owner: string): FeeLedger {
  try {
    return readLedger(owner);
  } catch {
    return { school: [], activities: [] };
  }
}

type ModuleSummary = Omit<Awaited<ReturnType<typeof fetchModuleSummary>>, "finance"> & {
  finance: Awaited<ReturnType<typeof fetchModuleSummary>>["finance"] | null;
  daycarePending?: number;
};

// Demo mode: derive every figure from the browser-local stores the modules
// themselves read, so the dashboard always agrees with those screens.
export async function fetchDemoStudents(_signal: AbortSignal): Promise<number> {
  return loadStudents().filter((s) => s.status === "Active").length;
}

// Demo sessions have no JWT, so the fee ledger is read under the same fixed
// demo owner key the Fees module writes to.

function demoFinance(today: string, monthExpenses: number) {
  const month = today.slice(0, 7);
  const monthLabel = new Date(today + "T00:00:00").toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  });
  const ledger = safeLedger(demoLedgerOwner);
  const feeStudents = loadStudents()
    .filter((s) => s.status === "Active")
    .map((s) => ({ id: String(s.id), name: s.name, className: s.className }));
  const fees = buildFees(feeStudents, ledger.school);

  const feesCollected = ledger.school
    .filter((p) => p.date.startsWith(month) && p.date <= today)
    .reduce((n, p) => n + p.amount, 0);
  const pendingFees = fees
    .filter((f) => f.feeType !== "Annual")
    .reduce((n, f) => n + balanceOf(f), 0);
  const extraCollected = ledger.activities
    .filter((p) => p.month === monthLabel)
    .reduce((n, p) => n + schoolShare(p), 0);
  const daycareCollected = careTotals(loadCareData().visits).collected;

  return {
    feesCollected,
    extraCollected,
    pendingFees,
    daycarePending: careTotals(loadCareData().visits).pending,
    monthIncome: feesCollected + extraCollected + daycareCollected,
    netIncome: feesCollected + extraCollected + daycareCollected - monthExpenses,
    monthNet: feesCollected + extraCollected - monthExpenses,
  };
}

export async function fetchDemoSummary(
  today: string,
  _signal: AbortSignal,
): Promise<ModuleSummary> {
  const students = loadStudents();
  const activeStudents = students.filter((s) => s.status === "Active");
  const expenses = loadExpenses();
  const attendance = loadAttendance();
  const care = loadCareData();
  const enquiries = await loadEnquiries();

  const month = today.slice(0, 7);

  const activeIds = new Set(activeStudents.map((s) => String(s.id)));
  const marks = new Map<string, AttendanceRecord>();
  for (const row of attendance) {
    if (row.date === today && activeIds.has(row.studentId)) marks.set(row.studentId, row);
  }

  const due = enquiries.filter(
    (e) => e.stage !== "Lost" && !e.followUpDone && !!e.nextFollowUp && e.nextFollowUp <= today,
  );

  const daycareCollected = careTotals(care.visits).collected;
  const daycarePending = careTotals(care.visits).pending;
  const totalExpenses = expenses.reduce((n, e) => n + e.amount, 0);
  const monthExpenses = expenses
    .filter((e) => e.date.startsWith(month) && e.date <= today)
    .reduce((n, e) => n + e.amount, 0);

  return {
    finance: demoFinance(today, monthExpenses),
    daycareCollected,
    newEnquiries: enquiries.length,
    admissions: enquiries.filter((e) => e.stage === "Admission").length,
    followUps: due.length,
    expenses: totalExpenses,
    monthExpenses,
    daycarePending,
    present:
      activeIds.size > 0
        ? [...marks.values()].filter((r) => r.status === "Present" || r.status === "Late").length
        : null,
  };
}

export async function fetchModuleSummary(today: string, signal: AbortSignal, owner: string) {
  // Backend summary is the source of truth for figures it provides;
  // local stores supplement fields the backend does not track.
  const [summary, students] = await Promise.all([
    json<BackendSummary>("/api/dashboard/summary", signal),
    json<BackendStudent[]>("/api/students", signal),
  ]);
  const expenses = loadExpenses();
  const attendance = loadAttendance();
  const care = loadCareData();
  const ledger = safeLedger(owner);

  const activeStudents = students.filter((student) => student.status === "Active");
  const activeIds = new Set(activeStudents.map((student) => String(student.id)));
  const feeStudents = activeStudents.map((student) => ({
    id: String(student.id),
    name: student.studentName ?? "",
    className: student.className ?? "Play Group",
  }));
  const fees = buildFees(feeStudents, ledger.school);

  const month = today.slice(0, 7);
  const monthLabel = new Date(today + "T00:00:00").toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  });

  const marks = new Map<string, AttendanceRecord>();
  for (const row of attendance) {
    if (row.date === today && activeIds.has(row.studentId)) marks.set(row.studentId, row);
  }

  const allEnquiries = await loadEnquiries();
  const due = allEnquiries.filter(
    (e) => e.stage !== "Lost" && !e.followUpDone && !!e.nextFollowUp && e.nextFollowUp <= today,
  );

  const schoolPending = fees
    .filter((f) => f.feeType !== "Annual")
    .reduce((n, f) => n + balanceOf(f), 0);
  const daycarePending = careTotals(care.visits).pending;
  const extraCollected = ledger.activities
    .filter((p) => p.month === monthLabel)
    .reduce((n, p) => n + schoolShare(p), 0);
  const daycareCollected = careTotals(care.visits).collected;
  const totalExpenses = expenses.reduce((n, e) => n + e.amount, 0);
  const monthExpenses = expenses
    .filter((e) => e.date.startsWith(month) && e.date <= today)
    .reduce((n, e) => n + e.amount, 0);

  // Prefer backend-computed values; fall back to local calculation only for
  // fields the backend does not track (daycare, follow-ups, attendance).
  const canSeeStudents = "totalStudents" in summary;
  const canSeeEnquiries = "totalEnquiries" in summary;
  const canSeeFees = "monthlyFeeCollections" in summary;
  const canSeeExpenses = "monthlyExpenses" in summary;

  const backendPendingFees = canSeeFees ? Number(summary.totalPendingFees ?? 0) : null;
  const backendMonthlyCollections = canSeeFees ? Number(summary.monthlyFeeCollections ?? 0) : null;
  const backendMonthExpenses = canSeeExpenses ? Number(summary.monthlyExpenses ?? 0) : null;
  const backendMonthlyBalance =
    canSeeFees && canSeeExpenses ? Number(summary.monthlyBalance ?? 0) : null;

  return {
    finance: {
      feesCollected: canSeeFees ? (backendMonthlyCollections ?? 0) : null,
      extraCollected: canSeeFees ? extraCollected : null,
      pendingFees: canSeeFees ? (backendPendingFees ?? schoolPending) : null,
      daycarePending: canSeeFees ? daycarePending : null,
      monthIncome: canSeeFees
        ? (backendMonthlyCollections ?? 0) + extraCollected + daycareCollected
        : null,
      netIncome: canSeeFees
        ? (backendMonthlyBalance ?? 0) + extraCollected + daycareCollected
        : null,
      monthNet: canSeeFees ? (backendMonthlyBalance ?? 0) + extraCollected : null,
    },
    newEnquiries: canSeeEnquiries ? Number(summary.totalEnquiries ?? 0) : null,
    admissions: canSeeEnquiries ? allEnquiries.filter((e) => e.stage === "Admission").length : null,
    followUps: canSeeEnquiries ? due.length : null,
    expenses: canSeeExpenses ? (backendMonthExpenses ?? totalExpenses) : null,
    monthExpenses: canSeeExpenses ? (backendMonthExpenses ?? monthExpenses) : null,
    present:
      canSeeStudents && activeIds.size > 0
        ? [...marks.values()].filter((r) => r.status === "Present" || r.status === "Late").length
        : null,
    daycareCollected: canSeeFees ? daycareCollected : null,
  };
}
