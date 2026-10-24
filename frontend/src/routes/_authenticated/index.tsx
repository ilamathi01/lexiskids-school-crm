import { createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import {
  CountBadge, DashboardHeader, DashboardSection, DateBadge, ListRow, NetIncomeCard, SummaryCard, type Tone, type DashLink,
} from "@/components/dashboard/Dashboard";
import { AppShell, ModulePlaceholder, modules, type ModuleId } from "@/components/shell/AppShell";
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
import { careTotals, useCareData } from "@/lib/daycare-store";
import { inr } from "@/data/fees";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "Dashboard · lexiskidsplayschool CRM" },
      { name: "description", content: "School & daycare dashboard: fees, attendance, admissions and follow-ups at a glance." },
      { property: "og:title", content: "Dashboard · lexiskidsplayschool CRM" },
      { property: "og:description", content: "Fees, attendance, admissions and follow-ups at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { m?: string | undefined; tab?: string | undefined } => ({
    m: typeof s["m"] === "string" ? s["m"] : undefined,
    tab: typeof s["tab"] === "string" ? s["tab"] : undefined,
  }),
  component: Index,
});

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
];

const moduleIds = modules.map((m) => m.id as string);

function Index() {
  return <CrmScreen {...Route.useSearch()} />;
}

export function CrmScreen({ m, tab }: { m?: string | undefined; tab?: string | undefined }) {
  const navigate = useNavigate();
  const location = useLocation();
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
}
