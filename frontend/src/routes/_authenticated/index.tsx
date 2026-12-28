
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
import { AppShell, ModulePlaceholder, modules, type ModuleId } from "@/components/shell/AppShell";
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

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "Dashboard · lexiskidsplayschool CRM" },
      {
        name: "description",
        content:
          "School & daycare dashboard: fees, attendance, admissions and follow-ups at a glance.",
      },
      { property: "og:title", content: "Dashboard · lexiskidsplayschool CRM" },
      {
        property: "og:description",
        content: "Fees, attendance, admissions and follow-ups at a glance.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (
    s: Record<string, unknown>,
  ): { m?: string | undefined; tab?: string | undefined } => ({
    m: typeof s["m"] === "string" ? s["m"] : undefined,
    tab: typeof s["tab"] === "string" ? s["tab"] : undefined,
  }),
  component: Index,
});

const summary: { label: string; value: string; tone: Tone; to: DashLink }[] = [
  { label: "Total students", value: "—", tone: "primary", to: { m: "students" } },
  { label: "New enquiries", value: "—", tone: "expense", to: { m: "admissions", tab: "Pipeline" } },
  { label: "Admissions", value: "—", tone: "income", to: { m: "admissions" } },
  { label: "Fees collected", value: "—", tone: "income", to: { m: "fees", tab: "School" } },
  { label: "Pending fees", value: "—", tone: "pending", to: { m: "fees", tab: "School" } },
  { label: "Daycare collection", value: "—", tone: "daycare", to: { m: "fees", tab: "Daycare" } },
  { label: "Extra-curricular", value: "—", tone: "activity", to: { m: "fees", tab: "Extra" } },
  { label: "Expenses", value: "—", tone: "pending", to: { m: "expenses" } },
  { label: "Net income", value: "—", tone: "income", to: { m: "reports" } },
  { label: "Today's attendance", value: "—", tone: "primary", to: { m: "attendance" } },
];

const moduleIds = modules.map((m) => m.id as string);

function Index() {
  return <CrmScreen {...Route.useSearch()} />;
}

export function CrmScreen({ m, tab }: { m?: string | undefined; tab?: string | undefined }) {
  const navigate = useNavigate();
  const location = useLocation();
  const active = (m && moduleIds.includes(m) ? m : "dashboard") as ModuleId;
  const demo = location.pathname === "/demo";

  return (
    <AppShell
      active={active}
      onSelect={(id) =>
        navigate({
          to: location.pathname === "/demo" ? "/demo" : "/",
          search: id === "dashboard" ? {} : { m: id },
        })
      }
      render={(id) => renderModule(id, tab, demo)}
    />
  );
}

function renderModule(id: ModuleId, tab?: string, demo = false) {
  if (id === "dashboard") return <DashboardView demo={demo} />;
  if (id === "students") return <StudentsModule />;
  if (id === "attendance") return <AttendanceModule />;
  if (id === "fees") return <FeesModule key={tab} initialTab={tab} />;
  if (id === "admissions") return <AdmissionsModule key={tab} initialTab={tab} />;
  if (id === "expenses") return <ExpensesModule demo={demo} />;
  if (id === "staff") return <StaffModule />;
  if (id === "calendar") return <CalendarModule />;
  if (id === "reports") return <ReportsModule />;
  if (id === "messages") return <CommunicationModule />;
  return <ModulePlaceholder id={id} />;
}

function DashboardView({ demo = false }: { demo?: boolean }) {
  const location = useLocation();
  const { students, events, moduleSummary, demoStudents, demoSummary, today, available } =
    useDashboard(location.pathname !== "/demo", demo);

  const liveStudents = available && !students.isError ? students.data : undefined;
  const studentCount = String(demo ? (demoStudents.data ?? "—") : (liveStudents ?? "—"));
  const upcomingEvents: CalendarEvent[] = available && !events.isError ? (events.data ?? []) : [];

  const saved = demo
    ? demoSummary.data
    : available && !moduleSummary.isError
      ? moduleSummary.data
      : undefined;

  const monthLabel = new Date(today + "T00:00:00").toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  });

  const count = (n: number | null | undefined) => (n == null ? "—" : String(n));

  const money = (n: number | null | undefined) =>
    n == null ? "—" : "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

  const values: Record<string, string> = {
    "Total students": studentCount,
    "New enquiries": count(saved?.newEnquiries),
    Admissions: count(saved?.admissions),
    "Fees collected": money(saved?.finance?.feesCollected),
    "Pending fees": money(saved?.finance?.pendingFees),
    "Extra-curricular": money(saved?.finance?.extraCollected),
    "Net income": money(saved?.finance?.netIncome),
    Expenses: money(saved?.expenses),
    "Daycare collection": money(saved?.daycareCollected),
    "Today's attendance": `${count(saved?.present)} / ${studentCount}`,
  };

  return (
    <>
      <DashboardHeader
        greeting="Good morning, Admin"
        school="lexiskidsplayschool"
        present={count(saved?.present)}
        total={studentCount}
        initials="AD"
      />

      <NetIncomeCard
        to={{ m: "reports" }}
        month={monthLabel}
        net={money(saved?.finance?.monthNet)}
        change="—"
        income={money(saved?.finance?.monthIncome)}
        expenses={money(saved?.monthExpenses)}
        trend={[]}
      />

      <main className="page-content space-y-3 pt-3">
        <div className="stats-grid gap-3">
          {summary.map((s) => (
            <SummaryCard key={s.label} {...s} value={values[s.label] ?? s.value} />
          ))}
        </div>

        <DashboardSection>
          <div className="record-grid gap-2.5">
            <ListRow
              leading={<CountBadge value={count(saved?.followUps)} tone="pending" />}
              to={{ m: "admissions", tab: "Follow-ups" }}
              title="Follow-ups due"
              subtitle={
                saved?.followUps == null
                  ? demo
                    ? "Cloud enquiries unavailable in demo"
                    : "Saved data unavailable"
                  : "Due today or overdue"
              }
            />

            {upcomingEvents.length === 0 && (
              <ListRow
                leading={<CountBadge value="—" tone="primary" />}
                to={{ m: "calendar" }}
                title="Upcoming events"
                subtitle={
                  demo
                    ? "Calendar events sync with Cloud and are unavailable in demo"
                    : !available || events.isError
                      ? "Backend data unavailable"
                      : events.isPending
                        ? "Loading events…"
                        : "No upcoming events"
                }
              />
            )}

            {upcomingEvents.map((event) => (
              <ListRow
                key={event.id}
                leading={
                  <DateBadge
                    day={event.start_date.slice(8, 10)}
                    month={new Date(event.start_date + "T00:00:00")
                      .toLocaleDateString("en-GB", {
                        month: "short",
                      })
                      .toUpperCase()}
                  />
                }
                to={{ m: "calendar" }}
                title={event.title}
                subtitle={`Event · ${new Date(event.start_date + "T00:00:00").toLocaleDateString(
                  "en-GB",
                  {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  },
                )}`}
              />
            ))}
          </div>
        </DashboardSection>
      </main>
    </>
  );
}
