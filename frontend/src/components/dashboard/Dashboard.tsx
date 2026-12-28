
import type { ReactNode } from "react";

import { ChevronRight, LogOut } from "lucide-react";

import { Link, useLocation } from "@tanstack/react-router";

import { PrimaryButton } from "@/components/shell/ui";
import { useLogout } from "@/hooks/use-logout";

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

export type DashLink = {
  m: string;
  tab?: string | undefined;
};

export type Tone =
  | "income"
  | "pending"
  | "daycare"
  | "activity"
  | "primary"
  | "expense";

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const focusCls =
  "block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";

const clickCls =
  `transition-[box-shadow,border-color,background-color] duration-200 hover:border-primary/40 hover:bg-primary-soft/30 hover:shadow-lg ${focusCls}`;

// Static mode: no hover colour, border or shadow change.
const clickClsInstant = focusCls;

const toneSoft: Record<Tone, string> = {
  income: "bg-income-soft",
  pending: "bg-pending-soft",
  daycare: "bg-daycare-soft",
  activity: "bg-activity-soft",
  primary: "bg-primary-soft",
  expense: "bg-expense-soft",
};

const toneSolid: Record<Tone, string> = {
  income: "bg-income",
  pending: "bg-pending",
  daycare: "bg-daycare",
  activity: "bg-activity",
  primary: "bg-primary",
  expense: "bg-expense",
};

const toneText: Record<Tone, string> = {
  income: "text-income",
  pending: "text-pending",
  daycare: "text-daycare",
  activity: "text-activity",
  primary: "text-primary",
  expense: "text-expense",
};

// --------------------------------------------------
// CARD NAVIGATION
// --------------------------------------------------

function CardLink({
  to,
  className,
  label,
  instant,
  children,
}: {
  to: DashLink;
  className: string;
  label: string;
  instant?: boolean;
  children: ReactNode;
}) {
  const location = useLocation();

  return (
    <Link
      to={location.pathname === "/demo" ? "/demo" : "/"}
      search={to}
      aria-label={label}
      className={`${className} ${instant ? clickClsInstant : clickCls}`}
    >
      {children}
    </Link>
  );
}

// --------------------------------------------------
// DASHBOARD HEADER
// --------------------------------------------------

export function DashboardHeader({
  greeting,
  school,
  present,
  total,
  initials,
}: {
  greeting: string;
  school: string;
  present: number | string;
  total: number | string;
  initials: string;
}) {
  const { logout, pending } = useLogout();

  return (
    <header className="dashboard-header bg-header md:rounded-[16px] rounded-b-[16px] pb-[64px] pt-8 text-primary-foreground">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">

        <div className="min-w-0">
          <p className="text-xs font-medium text-header-sub">
            {greeting}
          </p>

          <h1 className="mt-1 text-[21px] font-bold leading-tight">
            {school}
          </h1>

          <span className="mt-2 inline-flex h-[22px] items-center rounded-full bg-primary-foreground/20 px-3 text-[10.5px] font-semibold">
            Today {present} / {total} present
          </span>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <PrimaryButton
              variant="ghost"
              aria-label="Admin profile"
              className="grid h-11 w-11 place-items-center rounded-full bg-primary-foreground/20 px-0 text-xs font-bold text-primary-foreground"
            >
              {initials}
            </PrimaryButton>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end">
            <DropdownMenuLabel>
              User Profile
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              disabled={pending}
              onSelect={() => void logout()}
              className="min-h-11"
            >
              <LogOut className="h-4 w-4" />
              {pending ? "Logging out..." : "Logout"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

      </div>
    </header>
  );
}

// --------------------------------------------------
// NET INCOME CARD
// --------------------------------------------------

export function NetIncomeCard({
  to,
  month,
  net,
  change,
  income,
  expenses,
  trend,
}: {
  to: DashLink;
  month: string;
  net: string;
  change: string;
  income: string;
  expenses: string;
  trend: number[];
}) {
  const validTrend = trend.filter(Number.isFinite);

  const max = validTrend.length
    ? Math.max(...validTrend)
    : 0;

  const min = validTrend.length
    ? Math.min(...validTrend)
    : 0;

  const pts = validTrend.map((value, index) => [
    index * 26,
    26 - ((value - min) / (max - min || 1)) * 25 + 2,
  ]);

  const last = pts[pts.length - 1] ?? [0, 0];

  const isNegative = change.trim().startsWith("-");

  const isUnavailable = change.trim() === "—";

  return (
    <CardLink
      to={to}
      instant
      label={`Net income ${net} — open reports`}
      className="income-card relative -mt-[48px] rounded-[18px] border border-border bg-card p-4 shadow-card"
    >
      <div className="flex justify-between gap-2">

        <div className="min-w-0">

          <p className="text-[11px] font-medium text-muted-foreground">
            Net income · {month}
          </p>

          <p className="mt-1 text-[26px] font-bold leading-tight text-ink">
            {net}
          </p>

          <span
            className={`mt-1.5 inline-flex h-5 items-center rounded-full px-2.5 text-[10px] font-semibold ${
              isUnavailable
                ? "bg-muted text-muted-foreground"
                : isNegative
                  ? "bg-expense-soft text-expense"
                  : "bg-income-soft text-income"
            }`}
          >
            {isUnavailable
              ? "—"
              : `${isNegative ? "▼" : "▲"} ${change.replace(/^[+-]/, "")}`}
          </span>

        </div>

        <div className="flex shrink-0 flex-col items-end">

          <p className="text-[11px] font-semibold text-income">
            Income {income}
          </p>

          <p className="mt-0.5 text-[11px] font-semibold text-expense">
            Expenses {expenses}
          </p>

          {pts.length > 0 && (
            <svg
              viewBox={`-4 -2 ${(pts.length - 1) * 26 + 8} 34`}
              className="mt-auto h-8 w-28 text-income"
              aria-hidden="true"
              focusable="false"
            >
              <polyline
                points={pts
                  .map((point) => point.join(","))
                  .join(" ")}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <circle
                cx={last[0]}
                cy={last[1]}
                r="4"
                fill="currentColor"
              />
            </svg>
          )}

        </div>
      </div>
    </CardLink>
  );
}

// --------------------------------------------------
// SUMMARY CARD
// --------------------------------------------------

export function SummaryCard({
  label,
  value,
  tone,
  to,
}: {
  label: string;
  value: string;
  tone: Tone;
  to: DashLink;
}) {
  return (
    <CardLink
      to={to}
      label={`${label}: ${value}`}
      className="flex min-h-[62px] items-start justify-between rounded-[14px] border border-border bg-card px-3.5 py-3 shadow-card"
    >
      <div>
        <p className="text-[11px] font-medium text-muted-foreground">
          {label}
        </p>

        <p className="mt-1 text-lg font-bold text-ink">
          {value}
        </p>
      </div>

      <span
        className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full ${toneSoft[tone]}`}
      >
        <span
          className={`h-2 w-2 rounded-full ${toneSolid[tone]}`}
        />
      </span>
    </CardLink>
  );
}

// --------------------------------------------------
// DASHBOARD SECTION
// --------------------------------------------------

export function DashboardSection({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2.5">
      {title && (
        <h2 className="px-1 text-[13px] font-bold text-ink">
          {title}
        </h2>
      )}

      {children}
    </section>
  );
}

// --------------------------------------------------
// DASHBOARD CARD
// --------------------------------------------------

export const DashboardCard = ListRow;

// --------------------------------------------------
// LIST ROW
// --------------------------------------------------

export function ListRow({
  leading,
  title,
  subtitle,
  to,
}: {
  leading: ReactNode;
  title: string;
  subtitle: string;
  to: DashLink;
}) {
  return (
    <CardLink
      to={to}
      label={`${title} — ${subtitle}`}
      className="flex min-h-[60px] w-full items-center gap-3 rounded-[14px] border border-border bg-card px-3.5 py-2.5 text-left shadow-card"
    >
      {leading}

      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-bold text-ink">
          {title}
        </p>

        <p className="truncate text-[11px] text-muted-foreground">
          {subtitle}
        </p>
      </div>

      <ChevronRight className="h-4 w-4 text-muted-foreground" />
    </CardLink>
  );
}

// --------------------------------------------------
// COUNT BADGE
// --------------------------------------------------

export function CountBadge({
  value,
  tone,
}: {
  value: number | string;
  tone: Tone;
}) {
  return (
    <span
      className={`grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full text-sm font-bold ${toneSoft[tone]} ${toneText[tone]}`}
    >
      {value}
    </span>
  );
}

// --------------------------------------------------
// DATE BADGE
// --------------------------------------------------

export function DateBadge({
  day,
  month,
}: {
  day: string;
  month: string;
}) {
  return (
    <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-[10px] bg-primary-soft text-primary">

      <span className="text-sm font-bold leading-none">
        {day}
      </span>

      <span className="text-[8.5px] font-bold">
        {month}
      </span>

    </span>
  );
}
