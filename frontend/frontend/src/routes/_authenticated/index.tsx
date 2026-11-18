
import {
  createFileRoute,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import { useEffect } from "react";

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
  type ModuleId,
} from "@/components/shell/AppShell";

import { StudentsModule } from "@/components/students/Students";
import { AdmissionsModule } from "@/components/admissions/Admissions";
import { ExpensesModule } from "@/components/expenses/Expenses";
import { StaffModule } from "@/components/staff/Staff";
import { CalendarModule } from "@/components/calendar/Calendar";
import { ReportsModule } from "@/components/reports/Reports";
import { CommunicationModule } from "@/components/communication/Communication";
import { FeesModule } from "@/components/fees/Fees";
import { AttendanceModule } from "@/components/attendance/Attendance";

import { followUpsDueSummary } from "@/data/enquiries";
import { careTotals, useCareData } from "@/lib/daycare-store";
import { inr } from "@/data/fees";
import { hasLocalDemoSession } from "@/lib/local-demo";

type UserRole = "ADMIN" | "TEACHER" | "OFFICE" | "DEMO";

const ROLE_MODULES: Record<UserRole, readonly ModuleId[]> = {
  ADMIN: [
    "dashboard",
    "students",
    "admissions",
    "attendance",
    "fees",
    "expenses",
    "staff",
    "calendar",
    "reports",
    "messages",
  ],

  TEACHER: [
    "dashboard",
    "students",
    "attendance",
    "reports",
    "calendar",
  ],

  OFFICE: [
    "dashboard",
    "admissions",
    "fees",
    "attendance",
    "messages",
    "calendar",
  ],

  DEMO: [
    "dashboard",
    "students",
    "admissions",
    "attendance",
    "fees",
    "expenses",
    "staff",
    "calendar",
    "reports",
    "messages",
  ],
};

function getStoredRole(): UserRole | null {
  if (typeof window === "undefined") return null;

  const role = window.sessionStorage
    .getItem("schoolCrmRole")
    ?.trim()
    .toUpperCase()
    .replace(/^ROLE_/, "");

  if (
    role === "ADMIN" ||
    role === "TEACHER" ||
    role === "OFFICE" ||
    role === "DEMO"
  ) {
    return role;
  }

  return null;
}

function getStoredUsername(): string {
  if (typeof window === "undefined") return "";

  return window.sessionStorage.getItem("schoolCrmUsername") ?? "";
}

function hasAuthenticationSession(): boolean {
  if (typeof window === "undefined") return false;

  return Boolean(
    window.sessionStorage.getItem("schoolCrmToken"),
  );
}

export const Route = createFileRoute("/_authenticated/")({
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
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),

  validateSearch: (
    search: Record<string, unknown>,
  ): { m?: string; tab?: string } => ({
    m: typeof search.m === "string" ? search.m : undefined,
    tab: typeof search.tab === "string" ? search.tab : undefined,
  }),

  component: Index,
});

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
];

function Index() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!hasAuthenticationSession()) {
      void navigate({ to: "/auth", replace: true });
      return;
    }

    const role = getStoredRole();

    if (!role) {
      void navigate({ to: "/auth", replace: true });
      return;
    }

    if (role === "DEMO") {
      if (hasLocalDemoSession()) {
        void navigate({ to: "/demo", replace: true });
      } else {
        void navigate({ to: "/auth", replace: true });
      }
    }
  }, [navigate]);

  if (!hasAuthenticationSession()) return null;

  const role = getStoredRole();

  if (!role || role === "DEMO") return null;

  return <CrmScreen {...Route.useSearch()} />;
}

export function CrmScreen({
  m,
  tab,
}: {
  m?: string;
  tab?: string;
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const role = getStoredRole();
  const username = getStoredUsername();

  // ROLE_MODULES is a module-level constant.
  // This reference remains stable between renders.
  const allowedModules = role ? ROLE_MODULES[role] : [];

  const isDemoRoute = location.pathname === "/demo";

  const requestedModule =
    m && allowedModules.includes(m as ModuleId)
      ? (m as ModuleId)
      : "dashboard";

  useEffect(() => {
    if (!role || !hasAuthenticationSession()) {
      void navigate({ to: "/auth", replace: true });
      return;
    }

    if (role === "DEMO") {
      if (!hasLocalDemoSession() || !isDemoRoute) {
        void navigate({ to: "/auth", replace: true });
      }
      return;
    }

    if (isDemoRoute) {
      void navigate({ to: "/", replace: true });
      return;
    }

    if (m && !allowedModules.includes(m as ModuleId)) {
      void navigate({
        to: "/",
        search: {},
        replace: true,
      });
    }
  }, [m, navigate, role, isDemoRoute]);

  if (!role || !hasAuthenticationSession()) return null;

  if (role === "DEMO" && (!isDemoRoute || !hasLocalDemoSession())) {
    return null;
  }

  if (role !== "DEMO" && isDemoRoute) {
    return null;
  }

  return (
    <AppShell
      active={requestedModule}
      onSelect={(id) => {
        if (!allowedModules.includes(id)) return;

        void navigate({
          to: isDemoRoute ? "/demo" : "/",
          search: id === "dashboard" ? {} : { m: id },
        });
      }}
      render={(id) => {
        if (!allowedModules.includes(id)) {
          return <ModulePlaceholder id="dashboard" />;
        }

        return renderModule(id, tab, role, username);
      }}
    />
  );
}

function renderModule(
  id: ModuleId,
  tab: string | undefined,
  role: UserRole,
  username: string,
) {
  if (id === "dashboard") {
    return <DashboardView role={role} username={username} />;
  }

  if (id === "students") return <StudentsModule />;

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
  const fu = followUpsDueSummary();
  const { data } = useCareData();
  const totals = careTotals(data.visits);

  const firstName =
    username.split("@")[0]?.trim() || "Teacher";

  const greeting =
    role === "ADMIN"
      ? "Good morning, Admin"
      : role === "TEACHER"
        ? `Welcome, ${firstName}`
        : "Welcome, Office Team";

  const visibleSummary =
    role === "ADMIN"
      ? summary
      : role === "TEACHER"
        ? summary.filter((item) =>
            [
              "Total students",
              "Today's attendance",
            ].includes(item.label),
          )
        : summary.filter((item) =>
            [
              "Total students",
              "New enquiries",
              "Admissions",
              "Fees collected",
              "Pending fees",
              "Today's attendance",
            ].includes(item.label),
          );

  return (
    <>
      <DashboardHeader
        greeting={greeting}
        school="lexiskidsplayschool"
        present={78}
        total={86}
        initials={
          role === "ADMIN"
            ? "AD"
            : role === "TEACHER"
              ? firstName.slice(0, 2).toUpperCase()
              : "OF"
        }
      />

      {role === "ADMIN" && (
        <NetIncomeCard
          to={{ m: "reports" }}
          month="Oct 2026"
          net="₹1,12,350"
          change="12% vs Sep"
          income="₹1,86,400"
          expenses="₹74,050"
          trend={[40, 48, 45, 58, 68]}
        />
      )}

      <main className="page-content space-y-3 pt-3">
        <div className="stats-grid gap-3">
          {visibleSummary.map((item) => {
            let value = item.value;

            if (item.label === "Daycare collection") {
              value = inr(totals.collected);
            } else if (item.label === "Pending fees") {
              value = inr(42500 + totals.pending);
            } else if (item.label === "Fees collected") {
              value = inr(143600 + totals.collected);
            }

            return (
              <SummaryCard
                key={item.label}
                {...item}
                value={value}
              />
            );
          })}
        </div>

        {role === "ADMIN" && (
          <DashboardSection>
            <div className="record-grid gap-2.5">
              <ListRow
                leading={
                  <CountBadge value={fu.count} tone="pending" />
                }
                to={{ m: "admissions", tab: "Follow-ups" }}
                title="Follow-ups due"
                subtitle={
                  fu.next
                    ? `Next: ${fu.next.parent} · ${fu.next.child}`
                    : "All caught up"
                }
              />

              <ListRow
                leading={<DateBadge day="20" month="OCT" />}
                to={{ m: "calendar" }}
                title="Vijayadashami · Govt holiday"
                subtitle="Upcoming · Tue, 20 Oct"
              />

              <ListRow
                leading={<DateBadge day="31" month="OCT" />}
                to={{ m: "calendar" }}
                title="Annual Day rehearsal"
                subtitle="Event · Sat, 31 Oct"
              />
            </div>
          </DashboardSection>
        )}
      </main>
    </>
  );
}
