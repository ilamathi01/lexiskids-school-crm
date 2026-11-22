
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

type UserRole = "ADMIN" | "TEACHER" | "OFFICE" | "DEMO";

type ModuleItem = {
  id: Exclude<ModuleId, "more">;
  label: string;
  icon: LucideIcon;
};

/**
 * All available CRM modules.
 */
export const modules: ModuleItem[] = [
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

/**
 * Role-based navigation permissions.
 *
 * These permissions control frontend navigation only.
 * Backend APIs must independently enforce authorization.
 */
const ROLE_MODULES: Record<UserRole, readonly ModuleItem["id"][]> = {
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
    "attendance",
    "fees",
    "admissions",
    "expenses",
    "staff",
    "calendar",
    "reports",
    "messages",
  ],
};

/**
 * Mobile bottom navigation modules.
 */
const bottomIds: ModuleItem["id"][] = [
  "dashboard",
  "attendance",
  "fees",
  "admissions",
];

/**
 * Read and validate authenticated user role.
 */
function getUserRole(): UserRole | null {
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

/**
 * Get modules accessible to the current role.
 */
function getAllowedModules(): ModuleItem[] {
  const role = getUserRole();

  if (!role) {
    return [];
  }

  const allowedIds = ROLE_MODULES[role];

  return modules.filter((module) =>
    allowedIds.includes(module.id),
  );
}

function getBottomModules(
  allowedModules: ModuleItem[],
): ModuleItem[] {
  return allowedModules.filter((module) =>
    bottomIds.includes(module.id),
  );
}

function getMoreModules(
  allowedModules: ModuleItem[],
): ModuleItem[] {
  return allowedModules.filter(
    (module) => !bottomIds.includes(module.id),
  );
}

/**
 * Desktop sidebar.
 */
type SidebarProps = {
  active: ModuleId;
  onSelect: (id: ModuleId) => void;
  expanded: boolean;
  onToggle: () => void;
  allowedModules: ModuleItem[];
};

export function Sidebar({
  active,
  onSelect,
  expanded,
  onToggle,
  allowedModules,
}: SidebarProps) {
  const { logout, pending } = useLogout();

  return (
    <aside
      className={`app-sidebar fixed inset-y-0 left-0 z-20 hidden flex-col overflow-y-auto border-r border-border bg-card md:flex ${
        expanded ? "is-expanded" : ""
      }`}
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
        aria-label={
          expanded
            ? "Collapse navigation"
            : "Expand navigation"
        }
        title={
          expanded
            ? "Collapse navigation"
            : "Expand navigation"
        }
        className="sidebar-toggle mb-3 grid w-11 shrink-0 place-items-center px-0"
      >
        {expanded ? (
          <PanelLeftClose className="h-5 w-5" />
        ) : (
          <PanelLeftOpen className="h-5 w-5" />
        )}
      </PrimaryButton>

      <nav
        className="space-y-1"
        aria-label="Main navigation"
      >
        {allowedModules.map(({ id, label, icon: Icon }) => {
          const isActive = id === active;

          return (
            <PrimaryButton
              variant="ghost"
              key={id}
              onClick={() => onSelect(id)}
              aria-label={label}
              title={label}
              aria-current={
                isActive ? "page" : undefined
              }
              className={`flex h-11 w-full items-center gap-3 rounded-[12px] px-3 text-[13px] ${
                isActive
                  ? "bg-primary-soft font-bold text-primary"
                  : "font-medium text-muted-foreground hover:bg-muted"
              }`}
            >
              <Icon
                className="h-[18px] w-[18px] shrink-0"
                strokeWidth={1.8}
              />

              <span className="sidebar-label">
                {label}
              </span>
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
          <LogOut
            className="h-[18px] w-[18px] shrink-0"
            strokeWidth={1.8}
          />

          <span className="sidebar-label">
            {pending ? "Logging out..." : "Logout"}
          </span>
        </PrimaryButton>
      </div>
    </aside>
  );
}

/**
 * Mobile More menu.
 */
type MoreMenuProps = {
  open: boolean;
  onClose: () => void;
  onSelect: (id: ModuleId) => void;
  active: ModuleId;
  allowedModules: ModuleItem[];
};

export function MoreMenu({
  open,
  onClose,
  onSelect,
  active,
  allowedModules,
}: MoreMenuProps) {
  const { logout, pending } = useLogout();

  if (!open) {
    return null;
  }

  const moreModules = getMoreModules(allowedModules);

  return (
    <div
      className="fixed inset-0 z-30 md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="More modules"
    >
      <button
        aria-label="Close menu"
        onClick={onClose}
        className="absolute inset-0 bg-ink/40"
      />

      <div className="absolute inset-x-0 bottom-0 rounded-t-[20px] bg-card p-4 pb-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-ink">
            More
          </h2>

          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-11 w-11 place-items-center rounded-full text-muted-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {moreModules.map(
            ({ id, label, icon: Icon }) => {
              const isActive = id === active;

              return (
                <button
                  key={id}
                  onClick={() => {
                    onSelect(id);
                    onClose();
                  }}
                  aria-current={
                    isActive ? "page" : undefined
                  }
                  className={`flex h-20 flex-col items-center justify-center gap-1.5 rounded-[14px] border border-border text-[11px] font-semibold ${
                    isActive
                      ? "bg-primary-soft text-primary"
                      : "bg-card text-ink"
                  }`}
                >
                  <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-primary-soft text-primary">
                    <Icon
                      className="h-[18px] w-[18px]"
                      strokeWidth={1.8}
                    />
                  </span>

                  {label}
                </button>
              );
            },
          )}
        </div>

        <PrimaryButton
          variant="ghost"
          disabled={pending}
          onClick={() => void logout()}
          className="mt-3 flex w-full items-center gap-3 border-t border-border"
        >
          <LogOut className="h-5 w-5" />
          {pending ? "Logging out..." : "Logout"}
        </PrimaryButton>
      </div>
    </div>
  );
}

/**
 * Mobile bottom navigation.
 */
type BottomNavigationProps = {
  active: ModuleId;
  onSelect: (id: ModuleId) => void;
  onMore: () => void;
  allowedModules: ModuleItem[];
};

export function BottomNavigation({
  active,
  onSelect,
  onMore,
  allowedModules,
}: BottomNavigationProps) {
  const bottomModules = getBottomModules(allowedModules);
  const moreModules = getMoreModules(allowedModules);

  const items = [
    ...bottomModules,
    ...(moreModules.length > 0
      ? [
          {
            id: "more" as const,
            label: "More",
            icon: LayoutGrid,
          },
        ]
      : []),
  ];

  const moreActive =
    moreModules.length > 0 &&
    !bottomIds.includes(active as ModuleItem["id"]);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card md:hidden"
      aria-label="Mobile navigation"
    >
      <ul
        className="grid"
        style={{
          gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
        }}
      >
        {items.map(({ id, label, icon: Icon }) => {
          const isMore = id === "more";

          const isActive = isMore
            ? moreActive
            : id === active;

          return (
            <li key={id} className="relative">
              {isActive && (
                <span className="absolute left-1/2 top-0 h-[3px] w-8 -translate-x-1/2 rounded-full bg-primary" />
              )}

              <button
                onClick={() => {
                  if (isMore) {
                    onMore();
                  } else {
                    onSelect(id);
                  }
                }}
                aria-current={
                  isActive ? "page" : undefined
                }
                aria-label={label}
                className={`flex h-[60px] w-full flex-col items-center justify-center gap-1 text-[10px] ${
                  isActive
                    ? "font-bold text-primary"
                    : "font-medium text-muted-foreground"
                }`}
              >
                <Icon
                  className="h-5 w-5"
                  strokeWidth={1.8}
                />

                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Main application shell.
 */
type AppShellProps = {
  render: (active: ModuleId) => ReactNode;
  active: ModuleId;
  onSelect: (id: ModuleId) => void;
};

export function AppShell({
  render,
  active,
  onSelect,
}: AppShellProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] =
    useState(false);

  const allowedModules = getAllowedModules();

  const isAllowed = (id: ModuleId): boolean => {
    return allowedModules.some(
      (module) => module.id === id,
    );
  };

  const safeActive: ModuleId = isAllowed(active)
    ? active
    : "dashboard";

  function selectAllowedModule(id: ModuleId) {
    if (!isAllowed(id)) {
      return;
    }

    onSelect(id);
  }

  if (allowedModules.length === 0) {
    return (
      <main
        className="grid min-h-screen place-items-center bg-background p-6"
        role="alert"
      >
        <div className="max-w-md rounded-xl border border-border bg-card p-6 text-center">
          <h1 className="text-lg font-bold text-ink">
            Access denied
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Your account does not have permission to access
            the CRM modules. Please sign in again.
          </p>
        </div>
      </main>
    );
  }

  return (
    <div className="app-shell min-h-screen w-full bg-background">
      <Sidebar
        active={safeActive}
        onSelect={(id) => {
          selectAllowedModule(id);
          setSidebarExpanded(false);
        }}
        expanded={sidebarExpanded}
        onToggle={() =>
          setSidebarExpanded((value) => !value)
        }
        allowedModules={allowedModules}
      />

      <div className="app-main min-w-0 pb-24 md:pb-8">
        <div className="app-content min-w-0 w-full">
          {isAllowed(safeActive)
            ? render(safeActive)
            : null}
        </div>
      </div>

      <BottomNavigation
        active={safeActive}
        onSelect={selectAllowedModule}
        onMore={() => setMoreOpen(true)}
        allowedModules={allowedModules}
      />

      <MoreMenu
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        onSelect={selectAllowedModule}
        active={safeActive}
        allowedModules={allowedModules}
      />
    </div>
  );
}

/**
 * Placeholder for modules under development.
 */
export function ModulePlaceholder({
  id,
}: {
  id: ModuleId;
}) {
  const module = modules.find((item) => item.id === id);

  const Icon = module?.icon ?? LayoutGrid;

  return (
    <div className="px-4 pt-10">
      <h1 className="text-xl font-bold text-ink">
        {module?.label ?? "Module"}
      </h1>

      <div className="mt-6 flex flex-col items-center rounded-[14px] border border-border bg-card p-8 text-center shadow-card">
        <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-primary-soft text-primary">
          <Icon className="h-6 w-6" />
        </span>

        <p className="mt-3 text-[13px] font-bold text-ink">
          Coming soon
        </p>

        <p className="mt-1 text-[11px] text-muted-foreground">
          This module will be built next.
        </p>
      </div>
    </div>
  );
}
