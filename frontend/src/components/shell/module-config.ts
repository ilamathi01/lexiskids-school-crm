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
  MessageSquare,
} from "lucide-react";

import type { ModuleItem } from "./module-types";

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
