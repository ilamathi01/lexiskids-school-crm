import type { CalendarEvent, EventCategory } from "@/lib/calendar-events";
import { eventCategories } from "@/lib/calendar-events";
import { apiFetch } from "@/lib/session";

async function json<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await apiFetch(path, { signal });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return (await response.json()) as T;
}

type BackendStudent = { id?: number | string; status?: string | null };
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

// Dashboard-only adapter. Live totals come from Spring Boot; locally saved
// records supplement details the backend does not expose yet.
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
import { reportToday } from "@/lib/report-period";

const numberOr = (value: number | string | null | undefined) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export async function fetchModuleSummary(today: string, signal: AbortSignal, _owner: string) {
  const [summary, students] = await Promise.all([
    json<BackendSummary>("/api/dashboard/summary", signal),
    json<BackendStudent[]>("/api/students", signal),
  ]);
  const enquiries = rows<Enquiry>("lexis-enquiries-v1");
  const expenses = rows<Expense>("lexis-expenses-v1");
  const attendance = rows<AttendanceRecord>("playschool-attendance-records");
  const care = readSaved<CareData>("playschool-daycare-register");
  const month = today.slice(0, 7);
  const activeIds = new Set(
    students.filter((student) => student.status === "Active").map((student) => String(student.id)),
  );
  const marks = new Map<string, AttendanceRecord>();
  for (const row of attendance ?? []) {
    if (row.date === today && activeIds.has(row.studentId)) marks.set(row.studentId, row);
  }
  const due = enquiries?.filter(
    (e) => e.stage !== "Lost" && !e.followUpDone && !!e.nextFollowUp && e.nextFollowUp <= today,
  );
  const validExpenses = expenses?.every(
    (e) => Number.isFinite(e.amount) && typeof e.date === "string",
  );
  const totals = care && Array.isArray(care.visits) ? careTotals(care.visits) : null;
  const feesCollected = numberOr(summary.monthlyFeeCollections);
  const pendingFees = numberOr(summary.totalPendingFees);
  const monthlyExpenses = numberOr(summary.monthlyExpenses);
  const careRows = care?.visits
    ?.flatMap(carePayments)
    .filter((p) => reportToday(new Date(p.paidAt)) <= today);
  const daycare = careRows?.reduce((n, p) => n + p.amount, 0);
  const monthExpenses = expenses?.filter((e) => e.date.startsWith(month) && e.date <= today)
    .reduce((sum, e) => sum + e.amount, 0);

  return {
    finance: {
      feesCollected,
      extraCollected: 0,
      pendingFees,
      monthIncome: feesCollected,
      netIncome:
        feesCollected == null || daycare == null || !validExpenses
          ? null
          : feesCollected + daycare - expenses!.filter((e) => e.date <= today).reduce((n, e) => n + e.amount, 0),
      monthNet:
        feesCollected == null || !validExpenses
          ? null
          : feesCollected - (monthExpenses ?? 0),
    },
    newEnquiries: numberOr(summary.totalEnquiries),
    admissions: enquiries?.filter((e) => e.stage === "Admission").length ?? null,
    followUps: due?.length ?? null,
    expenses: validExpenses ? expenses!.reduce((sum, e) => sum + e.amount, 0) : monthlyExpenses,
    monthExpenses: validExpenses ? (monthExpenses ?? null) : monthlyExpenses,
    present:
      attendance && activeIds.size
        ? [...marks.values()].filter((r) => r.status === "Present" || r.status === "Late").length
        : null,
    daycareCollected: totals?.collected ?? daycare ?? null,
  };
}
