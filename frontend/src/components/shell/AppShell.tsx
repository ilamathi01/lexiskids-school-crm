import { useState, type ReactNode } from "react";
import {
  Home, Users, CalendarCheck, IndianRupee, UserPlus, Receipt, BadgeCheck, CalendarDays, BarChart3, LayoutGrid, X, type LucideIcon,
} from "lucide-react";

export type ModuleId =
  | "dashboard" | "students" | "attendance" | "fees" | "admissions"
  | "expenses" | "staff" | "calendar" | "reports" | "more";

export const modules: { id: ModuleId; label: string; icon: LucideIcon }[] = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "students", label: "Students", icon: Users },
  { id: "attendance", label: "Attendance", icon: CalendarCheck },
  { id: "fees", label: "Fees", icon: IndianRupee },
  { id: "admissions", label: "Admissions", icon: UserPlus },
  { id: "expenses", label: "Expenses", icon: Receipt },
  { id: "staff", label: "Staff", icon: BadgeCheck },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "reports", label: "Reports", icon: BarChart3 },
];

const bottomIds: ModuleId[] = ["dashboard", "attendance", "fees", "admissions"];
const moreModules = modules.filter((m) => !bottomIds.includes(m.id));

export function Sidebar({ active, onSelect }: { active: ModuleId; onSelect: (id: ModuleId) => void }) {
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-border bg-card p-4 md:flex">
      <div className="mb-6 flex items-center gap-2 px-2">
        <span className="bg-header grid h-9 w-9 place-items-center rounded-[10px] text-xs font-bold text-primary-foreground">LS</span>
        <span className="text-[15px] font-bold text-ink">Little Scholars</span>
      </div>
      <nav className="space-y-1">
        {modules.map(({ id, label, icon: Icon }) => {
          const on = id === active;
          return (
            <button key={id} onClick={() => onSelect(id)} aria-current={on ? "page" : undefined}
              className={`flex h-11 w-full items-center gap-3 rounded-[12px] px-3 text-[13px] ${on ? "bg-primary-soft font-bold text-primary" : "font-medium text-muted-foreground hover:bg-muted"}`}>
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />{label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

export function MoreMenu({ open, onClose, onSelect, active }: { open: boolean; onClose: () => void; onSelect: (id: ModuleId) => void; active: ModuleId }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-30 md:hidden" role="dialog" aria-label="More modules">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-ink/40" />
      <div className="absolute inset-x-0 bottom-0 rounded-t-[20px] bg-card p-4 pb-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-ink">More</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full text-muted-foreground"><X className="h-5 w-5" /></button>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {moreModules.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => { onSelect(id); onClose(); }}
              className={`flex h-20 flex-col items-center justify-center gap-1.5 rounded-[14px] border border-border text-[11px] font-semibold ${id === active ? "bg-primary-soft text-primary" : "bg-card text-ink"}`}>
              <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-primary-soft text-primary"><Icon className="h-[18px] w-[18px]" strokeWidth={1.8} /></span>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BottomNavigation({ active, onSelect, onMore }: { active: ModuleId; onSelect: (id: ModuleId) => void; onMore: () => void }) {
  const items = [...modules.filter((m) => bottomIds.includes(m.id)), { id: "more" as ModuleId, label: "More", icon: LayoutGrid }];
  const moreActive = !bottomIds.includes(active);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card md:hidden">
      <ul className="grid grid-cols-5">
        {items.map(({ id, label, icon: Icon }) => {
          const on = id === "more" ? moreActive : id === active;
          return (
            <li key={id} className="relative">
              {on && <span className="absolute left-1/2 top-0 h-[3px] w-8 -translate-x-1/2 rounded-full bg-primary" />}
              <button onClick={() => (id === "more" ? onMore() : onSelect(id))} aria-current={on ? "page" : undefined}
                className={`flex h-[60px] w-full flex-col items-center justify-center gap-1 text-[10px] ${on ? "font-bold text-primary" : "font-medium text-muted-foreground"}`}>
                <Icon className="h-5 w-5" strokeWidth={1.8} />{label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function AppShell({ render }: { render: (active: ModuleId) => ReactNode }) {
  const [active, setActive] = useState<ModuleId>("dashboard");
  const [moreOpen, setMoreOpen] = useState(false);
  return (
    <div className="min-h-screen bg-background">
      <Sidebar active={active} onSelect={setActive} />
      <div className="pb-24 md:pb-8 md:pl-60">
        <div className="mx-auto max-w-4xl">{render(active)}</div>
      </div>
      <BottomNavigation active={active} onSelect={setActive} onMore={() => setMoreOpen(true)} />
      <MoreMenu open={moreOpen} onClose={() => setMoreOpen(false)} onSelect={setActive} active={active} />
    </div>
  );
}

export function ModulePlaceholder({ id }: { id: ModuleId }) {
  const m = modules.find((x) => x.id === id);
  const Icon = m?.icon ?? LayoutGrid;
  return (
    <div className="px-4 pt-10">
      <h1 className="text-xl font-bold text-ink">{m?.label}</h1>
      <div className="mt-6 flex flex-col items-center rounded-[14px] border border-border bg-card p-8 text-center shadow-card">
        <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-primary-soft text-primary"><Icon className="h-6 w-6" /></span>
        <p className="mt-3 text-[13px] font-bold text-ink">Coming soon</p>
        <p className="mt-1 text-[11px] text-muted-foreground">This module will be built next.</p>
      </div>
    </div>
  );
}
