
import { useEffect, useState } from "react";
import {
  createFileRoute,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";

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

import { apiRequest } from "@/api";
import { hasLocalDemoSession } from "@/lib/local-demo";

type UserRole = "ADMIN" | "TEACHER" | "OFFICE" | "DEMO";

type DashboardSummary = {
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
    "calendar",
    "reports",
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
  if (typeof window === "undefined") {
    return null;
  }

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

function hasSession(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return Boolean(
    window.sessionStorage.getItem("schoolCrmToken"),
  );
}

export const Route = createFileRoute("/_authenticated/")({
  ssr: false,

  head: () => ({
    meta: [
      {
        title: "Dashboard · Lexis Kids CRM",
      },
      {
        name: "description",
        content:
          "School and daycare management dashboard for students, attendance, fees and admissions.",
      },
      {
        property: "og:title",
        content: "Dashboard · Lexis Kids CRM",
      },
      {
        property: "og:description",
        content:
          "Manage students, attendance, fees and admissions.",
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
    m: typeof search.m === "string" ? search.m : undefined,
    tab: typeof search.tab === "string" ? search.tab : undefined,
  }),

  component: Index,
});

function Index() {
  const navigate = useNavigate();

  useEffect(() => {
    const role = getStoredRole();

    if (!hasSession() || !role) {
      void navigate({
        to: "/auth",
        replace: true,
      });
      return;
    }

    if (role === "DEMO") {
      void navigate({
        to: "/demo",
        replace: true,
      });
    }
  }, [navigate]);

  const role = getStoredRole();

  if (!hasSession() || !role || role === "DEMO") {
    return null;
  }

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
  const isDemoRoute = location.pathname === "/demo";

  const validSession =
    hasSession() &&
    role !== null &&
    (isDemoRoute
      ? role === "DEMO" && hasLocalDemoSession()
      : role !== "DEMO");

  useEffect(() => {
    if (!validSession) {
      void navigate({
        to: "/auth",
        replace: true,
      });
    }
  }, [navigate, validSession]);

  if (!validSession || !role) {
    return null;
  }

  const allowedModules = ROLE_MODULES[role];

  const requestedModule =
    m && allowedModules.includes(m as ModuleId)
      ? (m as ModuleId)
      : "dashboard";

  function selectModule(id: ModuleId) {
    if (!allowedModules.includes(id)) {
      return;
    }

    void navigate({
      to: isDemoRoute ? "/demo" : "/",
      search:
        id === "dashboard"
          ? {}
          : { m: id },
    });
  }

  function renderModule(id: ModuleId) {
    if (!allowedModules.includes(id)) {
      return <ModulePlaceholder id="dashboard" />;
    }

    switch (id) {
      case "dashboard":
        return role === "DEMO"
          ? <DemoDashboard />
          : <LiveDashboard role={role} />;

      case "students":
        return <StudentsModule />;

      case "admissions":
        return <AdmissionsModule key={tab} initialTab={tab} />;

      case "attendance":
        return <AttendanceModule />;

      case "fees":
        return <FeesModule key={tab} initialTab={tab} />;

      case "expenses":
        return <ExpensesModule />;

      case "staff":
        return <StaffModule />;

      case "calendar":
        return <CalendarModule />;

      case "reports":
        return <ReportsModule />;

      case "messages":
        return <CommunicationModule />;

      default:
        return <ModulePlaceholder id={id} />;
    }
  }

  return (
    <AppShell
      active={requestedModule}
      onSelect={selectModule}
      render={renderModule}
    />
  );
}

function LiveDashboard({
  role,
}: {
  role: Exclude<UserRole, "DEMO">;
}) {
  const [summary, setSummary] =
    useState<DashboardSummary | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const data = await apiRequest<DashboardSummary>(
          "/dashboard/summary",
        );

        if (mounted) {
          setSummary(data);
        }
      } catch (cause) {
        if (mounted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load dashboard data.",
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      mounted = false;
    };
  }, []);

  const formatMoney = (value?: number) => {
    if (value === undefined || value === null) {
      return "—";
    }

    return `₹${Math.round(value).toLocaleString("en-IN")}`;
  };

  const cards: [string, string][] =
    role === "ADMIN"
      ? [
          [
            "Total students",
            String(summary?.totalStudents ?? 0),
          ],
          [
            "Total staff",
            String(summary?.totalStaff ?? 0),
          ],
          [
            "Enquiries",
            String(summary?.totalEnquiries ?? 0),
          ],
          [
            "Fee records",
            String(summary?.totalFeeRecords ?? 0),
          ],
          [
            "Pending fees",
            formatMoney(summary?.totalPendingFees),
          ],
          [
            "Monthly collections",
            formatMoney(summary?.monthlyFeeCollections),
          ],
          [
            "Monthly expenses",
            formatMoney(summary?.monthlyExpenses),
          ],
          [
            "Monthly balance",
            formatMoney(summary?.monthlyBalance),
          ],
        ]
      : role === "TEACHER"
        ? [
            [
              "Total students",
              String(summary?.totalStudents ?? 0),
            ],
          ]
        : [
            [
              "Enquiries",
              String(summary?.totalEnquiries ?? 0),
            ],
            [
              "Fee records",
              String(summary?.totalFeeRecords ?? 0),
            ],
            [
              "Pending fees",
              formatMoney(summary?.totalPendingFees),
            ],
            [
              "Monthly collections",
              formatMoney(summary?.monthlyFeeCollections),
            ],
          ];

  return (
    <main className="page-content space-y-4 px-4 pb-8 pt-5">
      <header>
        <p className="text-sm text-muted-foreground">
          {loading
            ? "Loading live data..."
            : summary?.date
              ? `Data as of ${summary.date}`
              : "Live database summary"}
        </p>

        <h1 className="mt-1 text-2xl font-bold text-ink">
          Dashboard
        </h1>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-pending-soft p-3 text-sm text-pending"
        >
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
          <article
            key={label}
            className="rounded-xl border border-border bg-card p-4"
          >
            <p className="text-xs text-muted-foreground">
              {label}
            </p>

            <p className="mt-2 text-xl font-bold text-ink">
              {loading ? "..." : value}
            </p>
          </article>
        ))}
      </section>
    </main>
  );
}

function DemoDashboard() {
  const cards: [string, string][] = [
    ["Total students", "86"],
    ["New enquiries", "12"],
    ["Admissions", "8"],
    ["Fees collected", "₹1,43,600"],
    ["Pending fees", "₹42,500"],
    ["Daycare collection", "₹18,200"],
    ["Expenses", "₹74,050"],
    ["Net income", "₹1,12,350"],
    ["Today's attendance", "78 / 86"],
  ];

  return (
    <main className="page-content space-y-4 px-4 pb-8 pt-5">
      <header>
        <p className="text-sm text-muted-foreground">
          Local Demo · Sample records
        </p>

        <h1 className="mt-1 text-2xl font-bold text-ink">
          Dashboard
        </h1>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([label, value]) => (
          <article
            key={label}
            className="rounded-xl border border-border bg-card p-4"
          >
            <p className="text-xs text-muted-foreground">
              {label}
            </p>

            <p className="mt-2 text-xl font-bold text-ink">
              {value}
            </p>
          </article>
        ))}
      </section>
    </main>
  );
}
