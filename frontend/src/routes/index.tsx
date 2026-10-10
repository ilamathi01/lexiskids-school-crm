import { createFileRoute } from "@tanstack/react-router";
import {
  CountBadge, DashboardHeader, DashboardSection, DateBadge, ListRow, NetIncomeCard, SummaryCard, type Tone,
} from "@/components/dashboard/Dashboard";
import { AppShell, ModulePlaceholder, type ModuleId } from "@/components/shell/AppShell";
import { StudentsModule } from "@/components/students/Students";
import { AdmissionsModule } from "@/components/admissions/Admissions";
import { followUpsDueSummary } from "@/data/enquiries";
import { ExpensesModule } from "@/components/expenses/Expenses";
import { StaffModule } from "@/components/staff/Staff";
import { FeesModule } from "@/components/fees/Fees";
import { AttendanceModule } from "@/components/attendance/Attendance";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard · Little Scholars CRM" },
      { name: "description", content: "School & daycare dashboard: fees, attendance, admissions and follow-ups at a glance." },
      { property: "og:title", content: "Dashboard · Little Scholars CRM" },
      { property: "og:description", content: "Fees, attendance, admissions and follow-ups at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const summary: { label: string; value: string; tone: Tone }[] = [
  { label: "Total students", value: "86", tone: "primary" },
  { label: "New enquiries", value: "12", tone: "expense" },
  { label: "Admissions", value: "8", tone: "income" },
  { label: "Fees collected", value: "₹1,43,600", tone: "income" },
  { label: "Pending fees", value: "₹42,500", tone: "pending" },
  { label: "Daycare collection", value: "₹18,200", tone: "daycare" },
  { label: "Extra-curricular", value: "₹24,600", tone: "activity" },
  { label: "Expenses", value: "₹74,050", tone: "pending" },
  { label: "Net income", value: "₹1,12,350", tone: "income" },
  { label: "Today's attendance", value: "78 / 86", tone: "primary" },
];

function Index() {
  return <AppShell render={renderModule} />;
}

function renderModule(id: ModuleId) {
  if (id === "dashboard") return <DashboardView />;
  if (id === "students") return <StudentsModule />;
  if (id === "attendance") return <AttendanceModule />;
  if (id === "fees") return <FeesModule />;
  if (id === "admissions") return <AdmissionsModule />;
  if (id === "expenses") return <ExpensesModule />;
  if (id === "staff") return <StaffModule />;
  return <ModulePlaceholder id={id} />;
}

function DashboardView() {
  const fu = followUpsDueSummary();
  return (
    <>
        <DashboardHeader greeting="Good morning, Admin" school="Little Scholars" present={78} total={86} initials="AD" />
        <NetIncomeCard month="Oct 2026" net="₹1,12,350" change="12% vs Sep" income="₹1,86,400" expenses="₹74,050" trend={[40, 48, 45, 58, 68]} />
        <main className="space-y-3 px-4 pt-3">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            {summary.map((s) => <SummaryCard key={s.label} {...s} />)}
          </div>
          <DashboardSection>
            <div className="grid gap-2.5 md:grid-cols-2">
              <ListRow leading={<CountBadge value={fu.count} tone="pending" />} title="Follow-ups due" subtitle={fu.next ? `Next: ${fu.next.parent} · ${fu.next.child}` : "All caught up"} />
              <ListRow leading={<DateBadge day="20" month="OCT" />} title="Vijayadashami · Govt holiday" subtitle="Upcoming · Tue, 20 Oct" />
              <ListRow leading={<DateBadge day="31" month="OCT" />} title="Annual Day rehearsal" subtitle="Event · Sat, 31 Oct" />
            </div>
          </DashboardSection>
        </main>
    </>
  );
}
