import type { LucideIcon } from "lucide-react";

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

export type ModuleItem = {
  id: Exclude<ModuleId, "more">;
  label: string;
  icon: LucideIcon;
};
