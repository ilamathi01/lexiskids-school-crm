import { createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, ModulePlaceholder, type ModuleId } from "@/components/shell/AppShell";
import { StudentsModule } from "@/components/students/Students";
import { AdmissionsModule } from "@/components/admissions/Admissions";
import { ExpensesModule } from "@/components/expenses/Expenses";
import { StaffModule } from "@/components/staff/Staff";
import { CalendarModule } from "@/components/calendar/Calendar";
import { ReportsModule } from "@/components/reports/Reports";
import { CommunicationModule } from "@/components/communication/Communication";
import { FeesModule } from "@/components/fees/Fees";
import { AttendanceModule } from "@/components/attendance/Attendance";
import { apiRequest } from "@/api";
import { hasLocalDemoSession } from "@/lib/local-demo";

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

function hasSession(): boolean {
  return typeof window !== "undefined" && Boolean(sessionStorage.getItem("schoolCrmToken"));
}

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "Dashboard · Lexis Kids CRM" },
      { name: "description", content: "Live school and daycare management dashboard." }
    ]
  }),
  validateSearch: (search: Record<string, unknown>): { m?: string; tab?: string } => ({
    m: typeof search.m === "string" ? search.m : undefined,
    tab: typeof search.tab === "string" ? search.tab : undefined,
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  useEffect(() => {
    const role = getStoredRole();
    if (!hasSession() || !role || role === "DEMO") {
      void navigate({ to: "/auth", replace: true });
    }
  }, [navigate]);

  if (!hasSession() || !getStoredRole() || getStoredRole() === "DEMO") return null;
  return <CrmScreen {...Route.useSearch()} />;
}

export function CrmScreen({ m, tab }: { m?: string; tab?: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const role = getStoredRole();
  const allowed = role ? ROLE_MODULES[role] : [];
  const requested = m && allowed.includes(m as ModuleId) ? (m as ModuleId) : "dashboard";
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

  return (
    <AppShell
      active={requested}
      onSelect={(id) => {
        if (allowed.includes(id)) {
          void navigate({ to: "/", search: id === "dashboard" ? {} : { m: id } });
        }
      }}
      render={(id) => {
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
      }}
    />
  );
}

function LiveDashboard({ role }: { role: Exclude<UserRole, "DEMO"> }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const token = sessionStorage.getItem("schoolCrmToken") ?? undefined;
    apiRequest<Summary>("/dashboard/summary", { token })
      .then((data) => {
        if (mounted) {
          setSummary(data);
          setError("");
        }
      })
      .catch((cause: unknown) => {
        if (mounted) {
          setError(cause instanceof Error ? cause.message : "Unable to load dashboard data.");
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const money = (value?: number) => (value === undefined ? "—" : `₹${Math.round(value).toLocaleString("en-IN")}`);
  const cards: [string, string][] =
    role === "ADMIN"
      ? [
          ["Total students", String(summary?.totalStudents ?? 0)],
          ["Total staff", String(summary?.totalStaff ?? 0)],
          ["Enquiries", String(summary?.totalEnquiries ?? 0)],
          ["Fee records", String(summary?.totalFeeRecords ?? 0)],
          ["Pending fees", money(summary?.totalPendingFees)],
          ["This month collected", money(summary?.monthlyFeeCollections)],
          ["This month expenses", money(summary?.monthlyExpenses)],
          ["Net this month", money(summary?.monthlyBalance)],
        ]
      : role === "TEACHER"
        ? [["Total students", String(summary?.totalStudents ?? 0)]]
        : [
            ["Enquiries", String(summary?.totalEnquiries ?? 0)],
            ["Fee records", String(summary?.totalFeeRecords ?? 0)],
            ["Pending fees", money(summary?.totalPendingFees)],
            ["This month collected", money(summary?.monthlyFeeCollections)],
          ];

  return (
    <main className="page-content space-y-4 px-4 pb-8 pt-5">
      <header>
        <p className="text-sm text-muted-foreground">
          {loading ? "Loading live data…" : summary?.date ? `Data as of ${summary.date}` : "Live database summary"}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-ink">Dashboard</h1>
      </header>
      {error && (
        <p role="alert" className="rounded-xl bg-pending-soft p-3 text-sm text-pending">
          Dashboard data unavailable: {error}
        </p>
      )}
      {!loading &&
        !error &&
        summary &&
        (summary.totalStudents ?? 0) === 0 &&
        (summary.totalStaff ?? 0) === 0 &&
        (summary.totalEnquiries ?? 0) === 0 &&
        (summary.totalFeeRecords ?? 0) === 0 && (
          <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            No CRM records found yet. Add real records to see dashboard totals.
          </p>
        )}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([label, value]) => (
          <article key={label} className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-2 text-xl font-bold text-ink">{loading ? "…" : value}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
