import { useState, type ReactNode } from "react";
import {
  Home,
  Users,
  CalendarCheck,
  IndianRupee,
  UserPlus,
  Receipt,
  BadgeCheck,
  CalendarDays,
  BarChart3,
  LayoutGrid,
  X,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  type LucideIcon,
} from "lucide-react";
import { PrimaryButton } from "@/components/shell/ui";
import { useLogout } from "@/hooks/use-logout";
import { getSessionRoles } from "@/lib/session";

export type ModuleId =
  | "dashboard"
  | "students"
  | "attendance"
  | "fees"
  | "admissions"
  | "expenses"
  | "staff"
  | "calendar"
  | "reports"
  | "messages"
  | "more";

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
  { id: "messages", label: "Messages", icon: MessageSquare },
];

export function canAccessModule(id: ModuleId, demo = false): boolean {
  if (demo || id === "dashboard" || id === "more") return true;
  const roles = getSessionRoles().map((r) => r.toUpperCase());
  if (roles.length === 0 || roles.includes("ADMIN")) return true;
  if (roles.includes("OFFICE")) {
    return id !== "expenses" && id !== "staff";
  }
  if (roles.includes("TEACHER")) {
    return id === "students" || id === "attendance" || id === "calendar" || id === "reports";
  }
  return false;
}

const bottomIds: ModuleId[] = ["dashboard", "attendance", "fees", "admissions"];

export function Sidebar({
  active,
  onSelect,
  expanded,
  onToggle,
  visibleModules,
}: {
  active: ModuleId;
  onSelect: (id: ModuleId) => void;
  expanded: boolean;
  onToggle: () => void;
  visibleModules: typeof modules;
}) {
  const { logout, pending } = useLogout();
  return (
    <aside
      className={`app-sidebar fixed inset-y-0 left-0 z-20 hidden flex-col overflow-y-auto border-r border-border bg-card md:flex ${expanded ? "is-expanded" : ""}`}
    >
      <div className="mb-6 flex min-w-0 items-center gap-2 px-2">
        <span className="bg-header grid h-9 w-9 shrink-0 place-items-center rounded-[10px] text-xs font-bold text-primary-foreground">
          LK
        </span>
        <span className="sidebar-label min-w-0 break-all text-[15px] font-bold text-ink">
          lexiskidsplayschool
        </span>
      </div>
      <PrimaryButton
        variant="ghost"
        onClick={onToggle}
        aria-label={expanded ? "Collapse navigation" : "Expand navigation"}
        title={expanded ? "Collapse navigation" : "Expand navigation"}
        className="sidebar-toggle mb-3 grid w-11 shrink-0 place-items-center px-0"
      >
        {expanded ? <PanelLeftClose className="h-5 w-5" /> : <PanelLeftOpen className="h-5 w-5" />}
      </PrimaryButton>
      <nav className="space-y-1">
        {visibleModules.map(({ id, label, icon: Icon }) => {
          const on = id === active;
          return (
            <PrimaryButton
              variant="ghost"
              key={id}
              onClick={() => onSelect(id)}
              aria-label={label}
              title={label}
              aria-current={on ? "page" : undefined}
              className={`flex h-11 w-full items-center gap-3 rounded-[12px] px-3 text-[13px] ${on ? "bg-primary-soft font-bold text-primary" : "font-medium text-muted-foreground hover:bg-muted"}`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
              <span className="sidebar-label">{label}</span>
            </PrimaryButton>
          );
        })}
      </nav>
      <div className="mt-auto border-t border-border pt-3">
        <PrimaryButton
          variant="ghost"
          onClick={() => void logout()}
          disabled={pending}
          aria-label="Logout"
          title="Logout"
          className="flex h-11 w-full items-center gap-3 rounded-[12px] px-3 text-[13px] font-medium text-muted-foreground hover:bg-muted"
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
          <span className="sidebar-label">Logout</span>
        </PrimaryButton>
      </div>
    </aside>
  );
}

export function MoreMenu({
  open,
  onClose,
  onSelect,
  active,
  visibleModules,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (id: ModuleId) => void;
  active: ModuleId;
  visibleModules: typeof modules;
}) {
  const { logout, pending } = useLogout();
  const moreList = visibleModules.filter((m) => !bottomIds.includes(m.id));
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-30 md:hidden" role="dialog" aria-label="More modules">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-ink/40" />
      <div className="absolute inset-x-0 bottom-0 rounded-t-[20px] bg-card p-4 pb-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-ink">More</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-11 w-11 place-items-center rounded-full text-muted-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {moreList.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                onSelect(id);
                onClose();
              }}
              className={`flex h-20 flex-col items-center justify-center gap-1.5 rounded-[14px] border border-border text-[11px] font-semibold ${id === active ? "bg-primary-soft text-primary" : "bg-card text-ink"}`}
            >
              <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-primary-soft text-primary">
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
              </span>
              {label}
            </button>
          ))}
        </div>
        <PrimaryButton
          variant="ghost"
          disabled={pending}
          onClick={() => void logout()}
          className="mt-3 flex w-full items-center gap-3 border-t border-border"
        >
          <LogOut className="h-5 w-5" />
          Logout
        </PrimaryButton>
      </div>
    </div>
  );
}

export function BottomNavigation({
  active,
  onSelect,
  onMore,
  visibleModules,
}: {
  active: ModuleId;
  onSelect: (id: ModuleId) => void;
  onMore: () => void;
  visibleModules: typeof modules;
}) {
  const pinned = visibleModules.filter((m) => bottomIds.includes(m.id));
  const hasMore = visibleModules.some((m) => !bottomIds.includes(m.id));
  const items = hasMore
    ? [...pinned, { id: "more" as ModuleId, label: "More", icon: LayoutGrid }]
    : pinned;
  const moreActive = hasMore && !bottomIds.includes(active);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card md:hidden">
      <ul
        className="grid"
        style={{ gridTemplateColumns: `repeat(${Math.max(1, items.length)}, minmax(0, 1fr))` }}
      >
        {items.map(({ id, label, icon: Icon }) => {
          const on = id === "more" ? moreActive : id === active;
          return (
            <li key={id} className="relative">
              {on && (
                <span className="absolute left-1/2 top-0 h-[3px] w-8 -translate-x-1/2 rounded-full bg-primary" />
              )}
              <button
                onClick={() => (id === "more" ? onMore() : onSelect(id))}
                aria-current={on ? "page" : undefined}
                className={`flex h-[60px] w-full flex-col items-center justify-center gap-1 text-[10px] ${on ? "font-bold text-primary" : "font-medium text-muted-foreground"}`}
              >
                <Icon className="h-5 w-5" strokeWidth={1.8} />
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function AppShell({
  render,
  active,
  onSelect: setActive,
  demo = false,
}: {
  render: (active: ModuleId) => ReactNode;
  active: ModuleId;
  onSelect: (id: ModuleId) => void;
  demo?: boolean;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const visibleModules = modules.filter((m) => canAccessModule(m.id, demo));
  return (
    <div className="app-shell min-h-screen w-full bg-background">
      <Sidebar
        active={active}
        onSelect={(id) => {
          setActive(id);
          setSidebarExpanded(false);
        }}
        expanded={sidebarExpanded}
        onToggle={() => setSidebarExpanded(!sidebarExpanded)}
        visibleModules={visibleModules}
      />
      <div className="app-main min-w-0 pb-24 md:pb-8">
        <div className="app-content min-w-0 w-full">{render(active)}</div>
      </div>
      <BottomNavigation
        active={active}
        onSelect={setActive}
        onMore={() => setMoreOpen(true)}
        visibleModules={visibleModules}
      />
      <MoreMenu
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        onSelect={setActive}
        active={active}
        visibleModules={visibleModules}
      />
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
        <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-primary-soft text-primary">
          <Icon className="h-6 w-6" />
        </span>
        <p className="mt-3 text-[13px] font-bold text-ink">Coming soon</p>
        <p className="mt-1 text-[11px] text-muted-foreground">This module will be built next.</p>
      </div>
    </div>
  );
}
