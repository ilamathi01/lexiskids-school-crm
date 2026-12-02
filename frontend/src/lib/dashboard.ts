export function formatDashboardMoney(value?: number): string {
  if (value === undefined || value === null) return "—";
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}
