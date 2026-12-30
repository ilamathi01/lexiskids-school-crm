import { createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";

import {
  CountBadge,
  DashboardHeader,
  DashboardSection,
  DateBadge,
  ListRow,
  NetIncomeCard,
  SummaryCard,
  type Tone,
  type DashLink,
} from "@/components/dashboard/Dashboard";

import {
  AppShell,
  ModulePlaceholder,
  canAccessModule,
  modules,
  type ModuleId,
} from "@/components/shell/AppShell";
import { getSessionRoles } from "@/lib/session";

import { StudentsModule } from "@/components/students/Students";
import { AdmissionsModule } from "@/components/admissions/Admissions";
import { ExpensesModule } from "@/components/expenses/Expenses";
import { StaffModule } from "@/components/staff/Staff";
import { CalendarModule } from "@/components/calendar/Calendar";
import { ReportsModule } from "@/components/reports/Reports";
import { CommunicationModule } from "@/components/communication/Communication";
import { FeesModule } from "@/components/fees/Fees";
import { AttendanceModule } from "@/components/attendance/Attendance";

import type { CalendarEvent } from "@/lib/calendar-events";

import { useDashboard } from "@/hooks/use-dashboard";

// --------------------------------------------------
// ROUTE CONFIGURATION
// --------------------------------------------------

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      {
        title: "Dashboard · lexiskidsplayschool CRM",
      },
      {
        name: "description",
        content:
          "School & daycare dashboard: fees, attendance, admissions and follow-ups at a glance.",
      },
      {
        property: "og:title",
        content: "Dashboard · lexiskidsplayschool CRM",
      },
      {
        property: "og:description",
        content: "Fees, attendance, admissions and follow-ups at a glance.",
      },
      {
        property: "og:type",
        content: "website",
      },
      {
        name: "twitter:card",
        content: "summary",
      },
    ],
  }),

  validateSearch: (
    search: Record<string, unknown>,
  ): {
    m?: string;
    tab?: string;
  } => ({
    ...(typeof search["m"] === "string" ? { m: search["m"] } : {}),
    ...(typeof search["tab"] === "string" ? { tab: search["tab"] } : {}),
  }),

  component: Index,
});

// --------------------------------------------------
// DASHBOARD SUMMARY CONFIGURATION
// --------------------------------------------------

const summary: {
  label: string;
  value: string;
  tone: Tone;
  to: DashLink;
}[] = [
  {
    label: "Total students",
    value: "—",
    tone: "primary",
    to: { m: "students" },
  },
  {
    label: "New enquiries",
    value: "—",
    tone: "expense",
    to: { m: "admissions", tab: "Pipeline" },
  },
  {
    label: "Admissions",
    value: "—",
    tone: "income",
    to: { m: "admissions" },
  },
  {
    label: "Fees collected",
    value: "—",
    tone: "income",
    to: { m: "fees", tab: "School" },
  },
  {
    label: "Pending fees",
    value: "—",
    tone: "pending",
    to: { m: "fees", tab: "School" },
  },
  {
    label: "Daycare collection",
    value: "—",
    tone: "daycare",
    to: { m: "fees", tab: "Daycare" },
  },
  {
    label: "Extra-curricular",
    value: "—",
    tone: "activity",
    to: { m: "fees", tab: "Extra" },
  },
  {
    label: "Expenses",
    value: "—",
    tone: "pending",
    to: { m: "expenses" },
  },
  {
    label: "Net income",
    value: "—",
    tone: "income",
    to: { m: "reports" },
  },
  {
    label: "Today's attendance",
    value: "—",
    tone: "primary",
    to: { m: "attendance" },
  },
];

const moduleIds = modules.map((module) => module.id as string);

// --------------------------------------------------
// MAIN ROUTE
// --------------------------------------------------

function Index() {
  return <CrmScreen {...Route.useSearch()} />;
}

// --------------------------------------------------
// CRM SCREEN
// --------------------------------------------------

export function CrmScreen({ m, tab }: { m?: string; tab?: string }) {
  const navigate = useNavigate();
  const location = useLocation();

  const demo = location.pathname === "/demo";

  const requested = (m && moduleIds.includes(m) ? m : "dashboard") as ModuleId;
  const active = canAccessModule(requested, demo) ? requested : "dashboard";

  return (
    <AppShell
      active={active}
      demo={demo}
      onSelect={(id) =>
        navigate({
          to: demo ? "/demo" : "/",
          search: id === "dashboard" ? {} : { m: id },
        })
      }
      render={(id) => renderModule(id, tab, demo)}
    />
  );
}

// --------------------------------------------------
// MODULE RENDERER
// --------------------------------------------------

function renderModule(id: ModuleId, tab?: string, demo = false) {
  if (!canAccessModule(id, demo)) {
    return <DashboardView demo={demo} />;
  }

  if (id === "dashboard") {
    return <DashboardView demo={demo} />;
  }

  if (id === "students") {
    return <StudentsModule demo={demo} />;
  }

  if (id === "attendance") {
    return <AttendanceModule demo={demo} />;
  }

  if (id === "fees") {
    return <FeesModule key={tab} initialTab={tab} demo={demo} />;
  }

  if (id === "admissions") {
    return <AdmissionsModule key={tab} initialTab={tab} demo={demo} />;
  }

  if (id === "expenses") {
    return <ExpensesModule demo={demo} />;
  }

  if (id === "staff") {
    return <StaffModule demo={demo} />;
  }

  if (id === "calendar") {
    return <CalendarModule demo={demo} />;
  }

  if (id === "reports") {
    return <ReportsModule demo={demo} />;
  }

  if (id === "messages") {
    return <CommunicationModule demo={demo} />;
  }

  return <ModulePlaceholder id={id} />;
}

// --------------------------------------------------
// FORMAT HELPERS
// --------------------------------------------------

function formatCount(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) {
    return "—";
  }

  return value.toLocaleString("en-IN");
}

function formatMoney(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) {
    return "—";
  }

  return (
    "₹" +
    value.toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })
  );
}

function formatMonth(today: string): string {
  const date = new Date(`${today}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return "Current month";
  }

  return date.toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  });
}

function formatEventDate(dateValue: string): string {
  const date = new Date(`${dateValue}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return dateValue;
  }

  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// --------------------------------------------------
// DASHBOARD VIEW
// --------------------------------------------------

function DashboardView({ demo = false }: { demo?: boolean }) {
  // IMPORTANT:
  // Enable the hook in both modes.
  // The hook itself separates demo and live queries.

  const { students, events, moduleSummary, demoStudents, demoSummary, today, available } =
    useDashboard(true, demo);

  // --------------------------------------------------
  // STUDENT DATA
  // --------------------------------------------------

  const studentQuery = demo ? demoStudents : students;

  const studentCount = studentQuery.data ?? null;

  const studentValue = formatCount(studentCount);

  // --------------------------------------------------
  // UPCOMING EVENTS
  // --------------------------------------------------

  const upcomingEvents: CalendarEvent[] =
    !demo && available && !events.isError ? (events.data ?? []) : [];

  // --------------------------------------------------
  // SUMMARY DATA
  // --------------------------------------------------

  const saved = demo
    ? demoSummary.data
    : available && !moduleSummary.isError
      ? moduleSummary.data
      : undefined;

  const monthLabel = formatMonth(today);

  // --------------------------------------------------
  // FINANCIAL AND SUMMARY VALUES
  // --------------------------------------------------

  const values: Record<string, string> = {
    "Total students": studentValue,

    "New enquiries": formatCount(saved?.newEnquiries),

    Admissions: formatCount(saved?.admissions),

    "Fees collected": formatMoney(saved?.finance?.feesCollected),

    "Pending fees": formatMoney(saved?.finance?.pendingFees),

    "Daycare collection": formatMoney(saved?.daycareCollected),

    "Extra-curricular": formatMoney(saved?.finance?.extraCollected),

    Expenses: formatMoney(saved?.monthExpenses),

    "Net income": formatMoney(saved?.finance?.netIncome),

    "Today's attendance": formatCount(saved?.present),
  };

  // --------------------------------------------------
  // LOADING AND ERROR STATES
  // --------------------------------------------------

  const isStudentLoading = studentQuery.isPending;

  const isSummaryLoading = demo ? demoSummary.isPending : available && moduleSummary.isPending;

  const hasStudentError = studentQuery.isError;

  const hasSummaryError = !demo && available && moduleSummary.isError;

  const hasAuthenticationError = !demo && !available;

  const roles = getSessionRoles().map((r) => r.toUpperCase());
  const isAdmin = demo || roles.includes("ADMIN");
  const isOffice = roles.includes("OFFICE");
  const isTeacherOnly = !demo && !isAdmin && !isOffice && roles.includes("TEACHER");
  const roleLabel = demo
    ? "Demo"
    : isAdmin
      ? "Admin"
      : isOffice
        ? "Office Admin"
        : isTeacherOnly
          ? "Teacher"
          : "Staff";
  const roleInitials = demo ? "DM" : isAdmin ? "AD" : isOffice ? "OA" : isTeacherOnly ? "TR" : "LK";

  const visibleCards = summary.filter((item) => {
    if (isTeacherOnly) {
      return item.label === "Total students" || item.label === "Today's attendance";
    }
    return canAccessModule(item.to.m as ModuleId, demo);
  });

  // --------------------------------------------------
  // HEADER
  // --------------------------------------------------

  return (
    <>
      <DashboardHeader
        greeting={`Good morning, ${roleLabel}`}
        school="lexiskidsplayschool"
        present={formatCount(saved?.present)}
        total={studentValue}
        initials={roleInitials}
      />

      {/* ------------------------------------------
          NET INCOME
      ------------------------------------------- */}

      {!isTeacherOnly && canAccessModule("reports", demo) && (
        <NetIncomeCard
          to={{ m: "reports" }}
          month={monthLabel}
          net={formatMoney(saved?.finance?.monthNet)}
          change="—"
          income={formatMoney(saved?.finance?.monthIncome)}
          expenses={formatMoney(saved?.monthExpenses)}
          trend={[]}
        />
      )}

      <main className="page-content space-y-3 pt-3">
        {/* ----------------------------------------
            API STATUS
        ----------------------------------------- */}

        {hasAuthenticationError && (
          <div
            role="alert"
            className="rounded-xl border border-pending/30 bg-pending-soft p-3 text-sm text-pending"
          >
            Authentication unavailable. Please log in again to load dashboard data.
          </div>
        )}

        {(hasStudentError || hasSummaryError) && (
          <div
            role="alert"
            className="rounded-xl border border-expense/30 bg-expense-soft p-3 text-sm text-expense"
          >
            Unable to load some dashboard data. Please check your server connection and try again.
          </div>
        )}

        {isStudentLoading && (
          <p role="status" className="px-1 text-xs text-muted-foreground">
            Loading student information...
          </p>
        )}

        {isSummaryLoading && (
          <p role="status" className="px-1 text-xs text-muted-foreground">
            Loading dashboard summary...
          </p>
        )}

        {/* ----------------------------------------
            SUMMARY CARDS
        ----------------------------------------- */}

        <div className="stats-grid gap-3">
          {visibleCards.map((item) => (
            <SummaryCard key={item.label} {...item} value={values[item.label] ?? item.value} />
          ))}
        </div>

        {/* ----------------------------------------
            FOLLOW-UPS AND EVENTS
        ----------------------------------------- */}

        <DashboardSection>
          <div className="record-grid gap-2.5">
            {canAccessModule("admissions", demo) && (
              <ListRow
                leading={<CountBadge value={formatCount(saved?.followUps)} tone="pending" />}
                to={{
                  m: "admissions",
                  tab: "Follow-ups",
                }}
                title="Follow-ups due"
                subtitle={
                  saved?.followUps == null
                    ? demo
                      ? "Demo follow-up data unavailable"
                      : "Backend data unavailable"
                    : "Due today or overdue"
                }
              />
            )}

            {/* ------------------------------------
                NO EVENTS
            ------------------------------------- */}

            {upcomingEvents.length === 0 && (
              <ListRow
                leading={<CountBadge value="—" tone="primary" />}
                to={{ m: "calendar" }}
                title="Upcoming events"
                subtitle={
                  demo
                    ? "Cloud calendar unavailable in demo"
                    : !available
                      ? "Login required"
                      : events.isError
                        ? "Unable to load events"
                        : events.isPending
                          ? "Loading events..."
                          : "No upcoming events"
                }
              />
            )}

            {/* ------------------------------------
                UPCOMING EVENTS
            ------------------------------------- */}

            {upcomingEvents.map((event) => (
              <ListRow
                key={event.id}
                leading={
                  <DateBadge
                    day={event.start_date.slice(8, 10)}
                    month={new Date(`${event.start_date}T00:00:00`)
                      .toLocaleDateString("en-GB", {
                        month: "short",
                      })
                      .toUpperCase()}
                  />
                }
                to={{ m: "calendar" }}
                title={event.title}
                subtitle={`Event · ${formatEventDate(event.start_date)}`}
              />
            ))}
          </div>
        </DashboardSection>
      </main>
    </>
  );
}
