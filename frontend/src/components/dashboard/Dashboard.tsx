import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

export type Tone = "income" | "pending" | "daycare" | "activity" | "primary" | "expense";

const toneSoft: Record<Tone, string> = {
  income: "bg-income-soft", pending: "bg-pending-soft", daycare: "bg-daycare-soft",
  activity: "bg-activity-soft", primary: "bg-primary-soft", expense: "bg-expense-soft",
};
const toneSolid: Record<Tone, string> = {
  income: "bg-income", pending: "bg-pending", daycare: "bg-daycare",
  activity: "bg-activity", primary: "bg-primary", expense: "bg-expense",
};
const toneText: Record<Tone, string> = {
  income: "text-income", pending: "text-pending", daycare: "text-daycare",
  activity: "text-activity", primary: "text-primary", expense: "text-expense",
};

export function DashboardHeader({ greeting, school, present, total, initials }: {
  greeting: string; school: string; present: number; total: number; initials: string;
}) {
  return (
    <header className="bg-header md:rounded-[16px] md:mt-4 md:mx-4 rounded-b-[16px] px-5 pb-[64px] pt-8 text-primary-foreground">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-header-sub">{greeting}</p>
          <h1 className="mt-1 text-[21px] font-bold leading-tight">{school}</h1>
          <span className="mt-2 inline-flex h-[22px] items-center rounded-full bg-primary-foreground/20 px-3 text-[10.5px] font-semibold">
            Today {present} / {total} present
          </span>
        </div>
        <button aria-label="Admin profile" className="grid h-11 w-11 place-items-center rounded-full bg-primary-foreground/20 text-xs font-bold">
          {initials}
        </button>
      </div>
    </header>
  );
}

export function NetIncomeCard({ month, net, change, income, expenses, trend }: {
  month: string; net: string; change: string; income: string; expenses: string; trend: number[];
}) {
  const max = Math.max(...trend), min = Math.min(...trend);
  const pts = trend.map((v, i) => [i * 26, 26 - ((v - min) / (max - min || 1)) * 25 + 2]);
  const last = pts[pts.length - 1] ?? [0, 0];
  return (
    <div className="relative -mt-[48px] mx-4 rounded-[18px] border border-border bg-card p-4 shadow-card">
      <div className="flex justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium text-muted-foreground">Net income · {month}</p>
          <p className="mt-1 text-[26px] font-bold leading-tight text-ink">{net}</p>
          <span className="mt-1.5 inline-flex h-5 items-center rounded-full bg-income-soft px-2.5 text-[10px] font-semibold text-income">▲ {change}</span>
        </div>
        <div className="flex flex-col items-end">
          <p className="text-[11px] font-semibold text-income">Income {income}</p>
          <p className="mt-0.5 text-[11px] font-semibold text-expense">Expenses {expenses}</p>
          <svg viewBox={`-4 -2 ${(trend.length - 1) * 26 + 8} 34`} className="mt-auto h-8 w-28 text-income" aria-hidden>
            <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={last[0]} cy={last[1]} r="4" fill="currentColor" />
          </svg>
        </div>
      </div>
    </div>
  );
}

export function SummaryCard({ label, value, tone }: { label: string; value: string; tone: Tone }) {
  return (
    <div className="flex min-h-[62px] items-start justify-between rounded-[14px] border border-border bg-card px-3.5 py-3 shadow-card">
      <div>
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 text-lg font-bold text-ink">{value}</p>
      </div>
      <span className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full ${toneSoft[tone]}`}>
        <span className={`h-2 w-2 rounded-full ${toneSolid[tone]}`} />
      </span>
    </div>
  );
}

export function DashboardSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="space-y-2.5">
      {title && <h2 className="px-1 text-[13px] font-bold text-ink">{title}</h2>}
      {children}
    </section>
  );
}

export const DashboardCard = ListRow;

export function ListRow({ leading, title, subtitle }: { leading: ReactNode; title: string; subtitle: string }) {
  return (
    <button className="flex min-h-[60px] w-full items-center gap-3 rounded-[14px] border border-border bg-card px-3.5 py-2.5 text-left shadow-card">
      {leading}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-bold text-ink">{title}</p>
        <p className="truncate text-[11px] text-muted-foreground">{subtitle}</p>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground" />
    </button>
  );
}

export function CountBadge({ value, tone }: { value: number | string; tone: Tone }) {
  return <span className={`grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full text-sm font-bold ${toneSoft[tone]} ${toneText[tone]}`}>{value}</span>;
}

export function DateBadge({ day, month }: { day: string; month: string }) {
  return (
    <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-[10px] bg-primary-soft text-primary">
      <span className="text-sm font-bold leading-none">{day}</span>
      <span className="text-[8.5px] font-bold">{month}</span>
    </span>
  );
}

