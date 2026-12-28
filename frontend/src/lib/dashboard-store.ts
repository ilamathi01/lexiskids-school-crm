
import type { CalendarEvent, EventCategory } from "@/lib/calendar-events";
import { eventCategories } from "@/lib/calendar-events";
import { apiFetch } from "@/lib/session";

// Demo-only dependencies. Never used by production dashboard fetching.
import { balanceOf } from "@/data/fees";
import {
  loadAttendance,
  type AttendanceRecord,
} from "@/lib/attendance-store";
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

// --------------------------------------------------
// API RESPONSE TYPES
// --------------------------------------------------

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

/**
 * Matches DashboardController.java.
 *
 * Properties are optional because the backend returns
 * different fields depending on the authenticated role.
 */
type BackendSummary = {
  date?: string;

  totalStudents?: number | null;
  totalStaff?: number | null;

  newEnquiries?: number | null;
  totalAdmissions?: number | null;

  totalFeeRecords?: number | null;
  totalPendingFees?: number | string | null;

  monthlyFeeCollections?: number | string | null;
  daycareCollection?: number | string | null;
  extraCurricularCollection?: number | string | null;

  monthlyIncome?: number | string | null;
  monthlyExpenses?: number | string | null;
  monthlyBalance?: number | string | null;

  todayPresent?: number | null;
  totalAttendance?: number | null;
  followUpsDue?: number | null;
};

export type DashboardFinance = {
  feesCollected: number | null;
  extraCollected: number | null;
  pendingFees: number | null;
  daycarePending: number | null;
  monthIncome: number | null;
  netIncome: number | null;
  monthNet: number | null;
};

export type ModuleSummary = {
  finance: DashboardFinance;

  newEnquiries: number | null;
  admissions: number | null;
  followUps: number | null;

  expenses: number | null;
  monthExpenses: number | null;

  present: number | null;
  daycareCollected: number | null;
  daycarePending: number | null;
};

// --------------------------------------------------
// COMMON HELPERS
// --------------------------------------------------

async function json<T>(
  path: string,
  signal: AbortSignal,
): Promise<T> {
  const response = await apiFetch(path, { signal });

  if (!response.ok) {
    throw new Error(
      `API request failed: ${path} (${response.status})`,
    );
  }

  return response.json() as Promise<T>;
}

/**
 * Preserve unavailable or unauthorized values as null.
 * Do not silently convert missing fields into zero.
 */
function readNumber(
  source: BackendSummary,
  key: keyof BackendSummary,
): number | null {
  if (!Object.prototype.hasOwnProperty.call(source, key)) {
    return null;
  }

  const value = source[key];

  if (value === null || value === undefined) {
    return null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : null;
}

// --------------------------------------------------
// CALENDAR
// --------------------------------------------------

function toCalendarEvent(
  row: BackendCalendarEvent,
): CalendarEvent {
  const category = row.eventType;

  return {
    id: String(row.id ?? ""),
    title: row.title ?? "Untitled event",

    start_date: String(row.eventDate ?? "").slice(0, 10),

    end_date: row.endDate
      ? String(row.endDate).slice(0, 10)
      : null,

    time: String(row.eventTime ?? "").slice(0, 5),

    category: eventCategories.includes(
      category as EventCategory,
    )
      ? (category as EventCategory)
      : "Events",

    description: row.description ?? "",
    location: row.location ?? "",
  };
}

// --------------------------------------------------
// LIVE BACKEND API FUNCTIONS
// --------------------------------------------------

/**
 * Get active student count from backend.
 */
export async function fetchActiveStudents(
  signal: AbortSignal,
): Promise<number> {
  const students = await json<BackendStudent[]>(
    "/api/students",
    signal,
  );

  if (!Array.isArray(students)) {
    throw new Error("Invalid students API response");
  }

  return students.filter(
    (student) =>
      student.status?.toLowerCase() === "active",
  ).length;
}

/**
 * Get upcoming calendar events from backend.
 */
export async function fetchUpcomingEvents(
  today: string,
  signal: AbortSignal,
): Promise<CalendarEvent[]> {
  const events = await json<BackendCalendarEvent[]>(
    "/api/calendar",
    signal,
  );

  if (!Array.isArray(events)) {
    throw new Error("Invalid calendar API response");
  }

  return events
    .map(toCalendarEvent)
    .filter(
      (event) =>
        !!event.start_date &&
        event.start_date >= today,
    )
    .sort((a, b) =>
      (a.start_date + a.time).localeCompare(
        b.start_date + b.time,
      ),
    )
    .slice(0, 2);
}

// --------------------------------------------------
// DEMO MODE ONLY
// --------------------------------------------------

function safeLedger(owner: string): FeeLedger {
  try {
    return readLedger(owner);
  } catch {
    return {
      school: [],
      activities: [],
    };
  }
}

export async function fetchDemoStudents(
  _signal: AbortSignal,
): Promise<number> {
  return loadStudents().filter(
    (student) => student.status === "Active",
  ).length;
}

function demoFinance(
  today: string,
  monthExpenses: number,
): DashboardFinance {
  const month = today.slice(0, 7);

  const monthLabel = new Date(
    today + "T00:00:00",
  ).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  });

  const ledger = safeLedger(demoLedgerOwner);

  const feeStudents = loadStudents()
    .filter((student) => student.status === "Active")
    .map((student) => ({
      id: String(student.id),
      name: student.name,
      className: student.className,
    }));

  const fees = buildFees(
    feeStudents,
    ledger.school,
  );

  const feesCollected = ledger.school
    .filter(
      (payment) =>
        payment.date.startsWith(month) &&
        payment.date <= today,
    )
    .reduce(
      (total, payment) => total + payment.amount,
      0,
    );

  const pendingFees = fees
    .filter((fee) => fee.feeType !== "Annual")
    .reduce(
      (total, fee) => total + balanceOf(fee),
      0,
    );

  const extraCollected = ledger.activities
    .filter((payment) => payment.month === monthLabel)
    .reduce(
      (total, payment) =>
        total + schoolShare(payment),
      0,
    );

  const daycareCollected = careTotals(
    loadCareData().visits,
  ).collected;

  return {
    feesCollected,
    extraCollected,
    pendingFees,
    daycarePending: careTotals(
      loadCareData().visits,
    ).pending,

    monthIncome:
      feesCollected +
      extraCollected +
      daycareCollected,

    netIncome:
      feesCollected +
      extraCollected +
      daycareCollected -
      monthExpenses,

    monthNet:
      feesCollected +
      extraCollected -
      monthExpenses,
  };
}

export async function fetchDemoSummary(
  today: string,
  _signal: AbortSignal,
): Promise<ModuleSummary> {
  const students = loadStudents();

  const activeStudents = students.filter(
    (student) => student.status === "Active",
  );

  const expenses = loadExpenses();
  const attendance = await loadAttendance();
  const care = loadCareData();
  const enquiries = await loadEnquiries();

  const activeIds = new Set(
    activeStudents.map((student) => String(student.id)),
  );

  const marks = new Map<string, AttendanceRecord>();

  for (const row of attendance) {
    if (
      row.date === today &&
      activeIds.has(row.studentId)
    ) {
      marks.set(row.studentId, row);
    }
  }

  const due = enquiries.filter(
    (enquiry) =>
      enquiry.stage !== "Lost" &&
      !enquiry.followUpDone &&
      !!enquiry.nextFollowUp &&
      enquiry.nextFollowUp <= today,
  );

  const daycareCollected = careTotals(
    care.visits,
  ).collected;

  const daycarePending = careTotals(
    care.visits,
  ).pending;

  const totalExpenses = expenses.reduce(
    (total, expense) => total + expense.amount,
    0,
  );

  const monthExpenses = expenses
    .filter(
      (expense) =>
        expense.date.startsWith(today.slice(0, 7)) &&
        expense.date <= today,
    )
    .reduce(
      (total, expense) => total + expense.amount,
      0,
    );

  const present =
    activeIds.size > 0
      ? [...marks.values()].filter(
          (record) =>
            record.status === "Present" ||
            record.status === "Late",
        ).length
      : null;

  return {
    finance: demoFinance(today, monthExpenses),

    newEnquiries: enquiries.length,

    admissions: enquiries.filter(
      (enquiry) => enquiry.stage === "Admission",
    ).length,

    followUps: due.length,

    expenses: totalExpenses,
    monthExpenses,

    present,
    daycareCollected,
    daycarePending,
  };
}

// --------------------------------------------------
// PRODUCTION DASHBOARD
// BACKEND IS THE ONLY DATA SOURCE
// --------------------------------------------------

export async function fetchModuleSummary(
  _today: string,
  signal: AbortSignal,
  _owner: string,
): Promise<ModuleSummary> {
  const summary = await json<BackendSummary>(
    "/api/dashboard/summary",
    signal,
  );

  if (
    typeof summary !== "object" ||
    summary === null ||
    Array.isArray(summary)
  ) {
    throw new Error("Invalid dashboard summary response");
  }

  // Read exactly the fields exposed by DashboardController.
  // Role-restricted or unavailable fields remain null.

  const feesCollected = readNumber(
    summary,
    "monthlyFeeCollections",
  );

  const pendingFees = readNumber(
    summary,
    "totalPendingFees",
  );

  const extraCollected = readNumber(
    summary,
    "extraCurricularCollection",
  );

  const daycareCollected = readNumber(
    summary,
    "daycareCollection",
  );

  const monthIncome = readNumber(
    summary,
    "monthlyIncome",
  );

  const monthExpenses = readNumber(
    summary,
    "monthlyExpenses",
  );

  const monthlyBalance = readNumber(
    summary,
    "monthlyBalance",
  );

  return {
    finance: {
      feesCollected,
      extraCollected,
      pendingFees,

      // Backend currently does not expose daycare pending fees.
      daycarePending: null,

      monthIncome,
      netIncome: monthlyBalance,
      monthNet: monthlyBalance,
    },

    newEnquiries: readNumber(
      summary,
      "newEnquiries",
    ),

    admissions: readNumber(
      summary,
      "totalAdmissions",
    ),

    followUps: readNumber(
      summary,
      "followUpsDue",
    ),

    expenses: monthExpenses,
    monthExpenses,

    present: readNumber(
      summary,
      "todayPresent",
    ),

    daycareCollected,
    daycarePending: null,
  };
}
