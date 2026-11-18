import { createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
<<<<<<< HEAD
import {
  CountBadge, DashboardHeader, DashboardSection, DateBadge, ListRow, NetIncomeCard, SummaryCard, type Tone, type DashLink,
} from "@/components/dashboard/Dashboard";
<<<<<<< HEAD
import { AppShell, ModulePlaceholder, modules, type ModuleId } from "@/components/shell/AppShell";
=======

import {
  AppShell,
  ModulePlaceholder,
  type ModuleId,
} from "@/components/shell/AppShell";

>>>>>>> origin/master
=======
import { useEffect, useState } from "react";
import { AppShell, ModulePlaceholder, type ModuleId } from "@/components/shell/AppShell";
>>>>>>> origin/master
import { StudentsModule } from "@/components/students/Students";
import { AdmissionsModule } from "@/components/admissions/Admissions";
import { followUpsDueSummary } from "@/data/enquiries";
import { ExpensesModule } from "@/components/expenses/Expenses";
import { StaffModule } from "@/components/staff/Staff";
import { CalendarModule } from "@/components/calendar/Calendar";
import { ReportsModule } from "@/components/reports/Reports";
import { CommunicationModule } from "@/components/communication/Communication";
import { FeesModule } from "@/components/fees/Fees";
import { AttendanceModule } from "@/components/attendance/Attendance";
<<<<<<< HEAD
import { careTotals, useCareData } from "@/lib/daycare-store";
import { inr } from "@/data/fees";
=======
import { apiRequest } from "@/api";
>>>>>>> origin/master
import { hasLocalDemoSession } from "@/lib/local-demo";

<<<<<<< HEAD
export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "Dashboard · lexiskidsplayschool CRM" },
      { name: "description", content: "School & daycare dashboard: fees, attendance, admissions and follow-ups at a glance." },
      { property: "og:title", content: "Dashboard · lexiskidsplayschool CRM" },
      { property: "og:description", content: "Fees, attendance, admissions and follow-ups at a glance." },
=======
type UserRole = "ADMIN" | "TEACHER" | "OFFICE" | "DEMO";
type Summary = {
  date?: string;
  totalStudents?: number;
  totalStaff?: number;
  totalEnquiries?: number;
  totalFeeRecords?: number;
  totalPendingFees?: number;
  monthlyFeeCollections?: number;
  monthlyExpenses?: number;
  monthlyBalance?: number;
};

const ROLE_MODULES: Record<UserRole, readonly ModuleId[]> = {
  ADMIN: ["dashboard", "students", "admissions", "attendance", "fees", "expenses", "staff", "calendar", "reports", "messages"],
  TEACHER: ["dashboard", "students", "attendance", "reports", "calendar"],
  OFFICE: ["dashboard", "admissions", "fees", "attendance", "messages", "calendar"],
  DEMO: [],
};

function getStoredRole(): UserRole | null {
  if (typeof window === "undefined") return null;
  const value = sessionStorage.getItem("schoolCrmRole")?.trim().toUpperCase().replace(/^ROLE_/, "");
  return value === "ADMIN" || value === "TEACHER" || value === "OFFICE" || value === "DEMO" ? value : null;
}
function hasSession() {
  return typeof window !== "undefined" && Boolean(sessionStorage.getItem("schoolCrmToken"));
}

export const Route = createFileRoute("/_authenticated/")({
<<<<<<< HEAD
  head: () => ({
    meta: [
      { title: "Dashboard · Lexis Kids CRM" },
      {
        name: "description",
        content:
          "School and daycare dashboard for students, attendance, fees and admissions.",
      },
      {
        property: "og:title",
        content: "Dashboard · Lexis Kids CRM",
      },
      {
        property: "og:description",
        content: "Students, attendance, fees and admissions.",
      },
>>>>>>> origin/master
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { m?: string | undefined; tab?: string | undefined } => ({
    m: typeof s["m"] === "string" ? s["m"] : undefined,
    tab: typeof s["tab"] === "string" ? s["tab"] : undefined,
=======
  head: () => ({ meta: [{ title: "Dashboard · Lexis Kids CRM" }, { name: "description", content: "Live school and daycare management dashboard." }] }),
  validateSearch: (search: Record<string, unknown>): { m?: string; tab?: string } => ({
    m: typeof search.m === "string" ? search.m : undefined,
    tab: typeof search.tab === "string" ? search.tab : undefined,
>>>>>>> origin/master
  }),
  component: Index,
});

<<<<<<< HEAD
<<<<<<< HEAD
const summary: { label: string; value: string; tone: Tone; to: DashLink }[] = [
  { label: "Total students", value: "86", tone: "primary", to: { m: "students" } },
  { label: "New enquiries", value: "12", tone: "expense", to: { m: "admissions", tab: "Pipeline" } },
  { label: "Admissions", value: "8", tone: "income", to: { m: "admissions" } },
  { label: "Fees collected", value: "₹1,43,600", tone: "income", to: { m: "fees", tab: "School" } },
  { label: "Pending fees", value: "₹42,500", tone: "pending", to: { m: "fees", tab: "School" } },
  { label: "Daycare collection", value: "₹18,200", tone: "daycare", to: { m: "fees", tab: "Daycare" } },
  { label: "Extra-curricular", value: "₹24,600", tone: "activity", to: { m: "fees", tab: "Extra" } },
  { label: "Expenses", value: "₹74,050", tone: "pending", to: { m: "expenses" } },
  { label: "Net income", value: "₹1,12,350", tone: "income", to: { m: "reports" } },
  { label: "Today's attendance", value: "78 / 86", tone: "primary", to: { m: "attendance" } },
=======
const summary: {
  label: string;
  value: string;
  tone: Tone;
  to: DashLink;
}[] = [
  {
    label: "Total students",
    value: "86",
    tone: "primary",
    to: { m: "students" },
  },
  {
    label: "New enquiries",
    value: "12",
    tone: "expense",
    to: { m: "admissions", tab: "Pipeline" },
  },
  {
    label: "Admissions",
    value: "8",
    tone: "income",
    to: { m: "admissions" },
  },
  {
    label: "Fees collected",
    value: "₹1,43,600",
    tone: "income",
    to: { m: "fees", tab: "School" },
  },
  {
    label: "Pending fees",
    value: "₹42,500",
    tone: "pending",
    to: { m: "fees", tab: "School" },
  },
  {
    label: "Daycare collection",
    value: "₹18,200",
    tone: "daycare",
    to: { m: "fees", tab: "Daycare" },
  },
  {
    label: "Extra-curricular collection",
    value: "₹24,600",
    tone: "activity",
    to: { m: "fees", tab: "Extra" },
  },
  {
    label: "Expenses",
    value: "₹74,050",
    tone: "pending",
    to: { m: "expenses" },
  },
  {
    label: "Net income",
    value: "₹1,12,350",
    tone: "income",
    to: { m: "reports" },
  },
  {
    label: "Today's attendance",
    value: "78 / 86",
    tone: "primary",
    to: { m: "attendance" },
  },
>>>>>>> origin/master
];

const moduleIds = modules.map((m) => m.id as string);

=======
>>>>>>> origin/master
function Index() {
<<<<<<< HEAD
=======
  const navigate = useNavigate();
  useEffect(() => {
    const role = getStoredRole();
    if (!hasSession() || !role || role === "DEMO") {
      if (role === "DEMO" && hasLocalDemoSession()) {
        void navigate({ to: "/auth", replace: true });
      } else {
        void navigate({ to: "/auth", replace: true });
      }
    }
  }, [navigate]);
<<<<<<< HEAD

  if (!hasAuthenticationSession()) return null;

  const role = getStoredRole();

  if (!role || role === "DEMO") return null;

>>>>>>> origin/master
  return <CrmScreen {...Route.useSearch()} />;
}

export function CrmScreen({ m, tab }: { m?: string | undefined; tab?: string | undefined }) {
  const navigate = useNavigate();
  const location = useLocation();
<<<<<<< HEAD
  const active = (m && moduleIds.includes(m) ? m : "dashboard") as ModuleId;
  return <AppShell active={active} onSelect={(id) => navigate({ to: location.pathname === "/demo" ? "/demo" : "/", search: id === "dashboard" ? {} : { m: id } })} render={(id) => renderModule(id, tab)} />;
}

function renderModule(id: ModuleId, tab?: string) {
  if (id === "dashboard") return <DashboardView />;
  if (id === "students") return <StudentsModule />;
  if (id === "attendance") return <AttendanceModule />;
  if (id === "fees") return <FeesModule key={tab} initialTab={tab} />;
  if (id === "admissions") return <AdmissionsModule key={tab} initialTab={tab} />;
  if (id === "expenses") return <ExpensesModule />;
  if (id === "staff") return <StaffModule />;
  if (id === "calendar") return <CalendarModule />;
  if (id === "reports") return <ReportsModule />;
  if (id === "messages") return <CommunicationModule />;
  return <ModulePlaceholder id={id} />;
}

function DashboardView() {
=======

=======
  if (!hasSession() || !getStoredRole() || getStoredRole() === "DEMO") return null;
  return <CrmScreen {...Route.useSearch()} />;
}

export function CrmScreen({ m, tab }: { m?: string; tab?: string }) {
  const navigate = useNavigate();
  const location = useLocation();
>>>>>>> origin/master
  const role = getStoredRole();
  const allowed = role ? ROLE_MODULES[role] : [];
  const requested = m && allowed.includes(m as ModuleId) ? m as ModuleId : "dashboard";
  const demoRoute = location.pathname === "/demo";

  useEffect(() => {
    if (!hasSession() || !role || role === "DEMO" || demoRoute) {
      void navigate({ to: "/auth", replace: true });
      return;
    }
    if (m && !allowed.includes(m as ModuleId)) {
      void navigate({ to: "/", search: {}, replace: true });
    }
  }, [allowed, demoRoute, m, navigate, role]);

  if (!role || role === "DEMO" || !hasSession() || demoRoute) return null;
  return <AppShell active={requested} onSelect={(id) => {
    if (allowed.includes(id)) void navigate({ to: "/", search: id === "dashboard" ? {} : { m: id } });
  }} render={(id) => {
    if (!allowed.includes(id)) return <ModulePlaceholder id="dashboard" />;
    if (id === "dashboard") return <LiveDashboard role={role} />;
    if (id === "students") return <StudentsModule />;
    if (id === "attendance") return <AttendanceModule />;
    if (id === "fees") return <FeesModule key={tab} initialTab={tab} />;
    if (id === "admissions") return <AdmissionsModule key={tab} initialTab={tab} />;
    if (id === "expenses") return <ExpensesModule />;
    if (id === "staff") return <StaffModule />;
    if (id === "calendar") return <CalendarModule />;
    if (id === "reports") return <ReportsModule />;
    if (id === "messages") return <CommunicationModule />;
    return <ModulePlaceholder id={id} />;
  }} />;
}

function LiveDashboard({ role }: { role: Exclude<UserRole, "DEMO"> }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let mounted = true;
    const token = sessionStorage.getItem("schoolCrmToken") ?? undefined;
    apiRequest<Summary>("/dashboard/summary", { token })
      .then((data) => { if (mounted) { setSummary(data); setError(""); } })
      .catch((cause: unknown) => { if (mounted) setError(cause instanceof Error ? cause.message : "Unable to load dashboard data."); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const money = (value?: number) => value === undefined ? "—" : `₹${Math.round(value).toLocaleString("en-IN")}`;
  const cards: [string, string][] = role === "ADMIN"
    ? [["Total students", String(summary?.totalStudents ?? 0)], ["Total staff", String(summary?.totalStaff ?? 0)], ["Enquiries", String(summary?.totalEnquiries ?? 0)], ["Fee records", String(summary?.totalFeeRecords ?? 0)], ["Pending fees", money(summary?.totalPendingFees)], ["This month collected", money(summary?.monthlyFeeCollections)], ["This month expenses", money(summary?.monthlyExpenses)], ["Net this month", money(summary?.monthlyBalance)]]
    : role === "TEACHER"
      ? [["Total students", String(summary?.totalStudents ?? 0)]]
      : [["Enquiries", String(summary?.totalEnquiries ?? 0)], ["Fee records", String(summary?.totalFeeRecords ?? 0)], ["Pending fees", money(summary?.totalPendingFees)], ["This month collected", money(summary?.monthlyFeeCollections)]];

<<<<<<< HEAD
  if (id === "attendance") return <AttendanceModule />;

  if (id === "fees") {
    return <FeesModule key={tab} initialTab={tab} />;
  }

  if (id === "admissions") {
    return <AdmissionsModule key={tab} initialTab={tab} />;
  }

  if (id === "expenses") return <ExpensesModule />;

  if (id === "staff") return <StaffModule />;

  if (id === "calendar") return <CalendarModule />;

  if (id === "reports") return <ReportsModule />;

  if (id === "messages") return <CommunicationModule />;

  return <ModulePlaceholder id={id} />;
}

function DashboardView({
  role,
  username,
}: {
  role: UserRole;
  username: string;
}) {
  // Demo dashboard uses static sample values.
  // Production hooks are not called in the demo branch.
  if (role === "DEMO") {
    return <DemoDashboardView />;
  }

  return (
    <ProductionDashboardView
      role={role}
      username={username}
    />
  );
}

function DemoDashboardView() {
  return (
    <>
      <DashboardHeader
        greeting="Welcome to Local Demo"
        school="lexiskidsplayschool"
        present={78}
        total={86}
        initials="DE"
      />

      <NetIncomeCard
        to={{ m: "reports" }}
        month="Sample month"
        net="₹1,12,350"
        change="Sample figures"
        income="₹1,86,400"
        expenses="₹74,050"
        trend={[40, 48, 45, 58, 68]}
      />

      <main className="page-content space-y-3 pt-3">
        <div className="stats-grid gap-3">
          {summary.map((item) => (
            <SummaryCard
              key={item.label}
              {...item}
            />
          ))}
        </div>

        <DashboardSection>
          <div className="record-grid gap-2.5">
            <ListRow
              leading={
                <CountBadge value={5} tone="pending" />
              }
              to={{ m: "admissions", tab: "Follow-ups" }}
              title="Follow-ups due"
              subtitle="5 sample parent follow-ups"
            />

            <ListRow
              leading={<DateBadge day="12" month="NOV" />}
              to={{ m: "calendar" }}
              title="Children's Day celebration"
              subtitle="Upcoming · 12 November"
            />

            <ListRow
              leading={<DateBadge day="20" month="NOV" />}
              to={{ m: "calendar" }}
              title="Parent-teacher meeting"
              subtitle="Upcoming · 20 November"
            />

            <ListRow
              leading={<DateBadge day="28" month="NOV" />}
              to={{ m: "calendar" }}
              title="Monthly activity day"
              subtitle="Upcoming · 28 November"
            />
          </div>
        </DashboardSection>
      </main>
    </>
  );
}

function ProductionDashboardView({
  role,
  username,
}: {
  role: Exclude<UserRole, "DEMO">;
  username: string;
}) {
>>>>>>> origin/master
  const fu = followUpsDueSummary();
  const { data } = useCareData();
  const totals = careTotals(data.visits);
  return (
    <>
        <DashboardHeader greeting="Good morning, Admin" school="lexiskidsplayschool" present={78} total={86} initials="AD" />
        <NetIncomeCard to={{ m: "reports" }} month="Oct 2026" net="₹1,12,350" change="12% vs Sep" income="₹1,86,400" expenses="₹74,050" trend={[40, 48, 45, 58, 68]} />
        <main className="page-content space-y-3 pt-3">
          <div className="stats-grid gap-3">
            {summary.map((s) => <SummaryCard key={s.label} {...s} value={s.label === "Daycare collection" ? inr(totals.collected) : s.label === "Pending fees" ? inr(42500 + totals.pending) : s.label === "Fees collected" ? inr(143600 + totals.collected) : s.value} />)}
          </div>
          <DashboardSection>
            <div className="record-grid gap-2.5">
              <ListRow leading={<CountBadge value={fu.count} tone="pending" />} to={{ m: "admissions", tab: "Follow-ups" }} title="Follow-ups due" subtitle={fu.next ? `Next: ${fu.next.parent} · ${fu.next.child}` : "All caught up"} />
              <ListRow leading={<DateBadge day="20" month="OCT" />} to={{ m: "calendar" }} title="Vijayadashami · Govt holiday" subtitle="Upcoming · Tue, 20 Oct" />
              <ListRow leading={<DateBadge day="31" month="OCT" />} to={{ m: "calendar" }} title="Annual Day rehearsal" subtitle="Event · Sat, 31 Oct" />
            </div>
          </DashboardSection>
        </main>
    </>
  );
=======
  return <main className="page-content space-y-4 px-4 pb-8 pt-5">
    <header><p className="text-sm text-muted-foreground">{loading ? "Loading live data…" : summary?.date ? `Data as of ${summary.date}` : "Live database summary"}</p><h1 className="mt-1 text-2xl font-bold text-ink">Dashboard</h1></header>
    {error && <p role="alert" className="rounded-xl bg-pending-soft p-3 text-sm text-pending">Dashboard data unavailable: {error}</p>}
    {!loading && !error && summary && (summary.totalStudents ?? 0) === 0 && (summary.totalStaff ?? 0) === 0 && (summary.totalEnquiries ?? 0) === 0 && (summary.totalFeeRecords ?? 0) === 0 && <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">No CRM records found yet. Add real records to see dashboard totals.</p>}
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">{cards.map(([label, value]) => <article key={label} className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-xl font-bold text-ink">{loading ? "…" : value}</p></article>)}</section>
  </main>;
>>>>>>> origin/master
}
