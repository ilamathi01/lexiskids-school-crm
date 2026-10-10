import { initialStudents } from "./students";

// Mock data layer — swap these with database queries later.
export const terms = ["Term 1", "Term 2", "Term 3"] as const;
export type Term = (typeof terms)[number];
export const paymentMethods = ["Cash", "UPI", "Bank transfer", "Cheque", "Card"] as const;

export type FeeRecord = {
  id: string; studentId: string; studentName: string; className: string;
  term: Term; dueDate: string; total: number; paid: number; discount: number;
};
export type Payment = {
  id: string; feeId: string; studentName: string; term: Term; amount: number;
  date: string; method: string; discount: number; notes: string;
};

export const balanceOf = (f: Pick<FeeRecord, "total" | "paid" | "discount">) => Math.max(0, f.total - f.discount - f.paid);
export const statusOf = (f: FeeRecord): "Paid" | "Pending" | "Partial" =>
  balanceOf(f) === 0 ? "Paid" : f.paid > 0 ? "Partial" : "Pending";

const dues: Record<Term, string> = { "Term 1": "10/06/2026", "Term 2": "10/10/2026", "Term 3": "10/01/2027" };
const active = initialStudents.filter((s) => s.status === "Active");

export const initialFees: FeeRecord[] = active.slice(0, 14).flatMap((s, i) =>
  terms.map((t, ti) => {
    const total = 12000 + (i % 4) * 2500;
    const discount = i % 5 === 0 ? 1000 : 0;
    const paid = ti === 0 ? total - discount : ti === 1 ? [0, 5000, total - discount, 3000][i % 4] ?? 0 : 0;
    return { id: `${s.id}-${ti + 1}`, studentId: s.id, studentName: s.name, className: s.className, term: t, dueDate: dues[t], total, paid, discount };
  }),
);

// Daycare
export const daycareRates = { hourly: 100, saturday: 200, holiday: 300, snacks: 50 };
export type DayType = "Weekday" | "Saturday" | "Holiday";
export type DaycareDay = { date: string; checkIn: string; checkOut: string; type: DayType; snacks: boolean };

export const toMinutes = (t: string) => { const [h, m] = t.split(":").map(Number); return (h ?? 0) * 60 + (m ?? 0); };
export const hoursBetween = (a: string, b: string) => Math.max(0, (toMinutes(b) - toMinutes(a)) / 60);
export const fmtTime = (t: string) => { const [h = 0, m = 0] = t.split(":").map(Number); return `${String(((h + 11) % 12) + 1).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

const daycareKids = active.filter((s) => s.daycare).slice(0, 6);
const times = [["08:30", "17:30"], ["09:00", "16:00"], ["08:15", "18:00"], ["10:00", "14:30"]];
export const daycareLogs = daycareKids.map((s, k) => ({
  studentId: s.id,
  name: k === 0 ? "Aarav Kumar" : s.name,
  days: Array.from({ length: 22 }, (_, d): DaycareDay => {
    const [ci, co] = times[(d + k) % times.length] as [string, string];
    return { date: `${String(d + 1).padStart(2, "0")} Oct`, checkIn: ci, checkOut: co, type: d % 7 === 5 ? "Saturday" : d === 19 ? "Holiday" : "Weekday", snacks: (d + k) % 3 !== 0 };
  }),
}));

export function daycareBill(days: DaycareDay[], r = daycareRates) {
  const hours = days.reduce((a, d) => a + hoursBetween(d.checkIn, d.checkOut), 0);
  const sat = days.filter((d) => d.type === "Saturday").length;
  const hol = days.filter((d) => d.type === "Holiday").length;
  const snacks = days.filter((d) => d.snacks).length;
  const lines = [
    { label: `Care hours · ${hours.toFixed(1)} h × ₹${r.hourly}`, amount: Math.round(hours * r.hourly) },
    { label: `Saturday care · ${sat} × ₹${r.saturday}`, amount: sat * r.saturday },
    { label: `Holiday care · ${hol} × ₹${r.holiday}`, amount: hol * r.holiday },
    { label: `Snacks · ${snacks} × ₹${r.snacks}`, amount: snacks * r.snacks },
  ];
  return { hours, lines, total: lines.reduce((a, l) => a + l.amount, 0) };
}

// Extra-curricular
export const activities = ["Chess", "Keyboard/Piano", "Drawing", "Tuition", "Other"] as const;
export type ActivityPayment = { id: string; studentName: string; activity: string; month: string; amount: number };
export const months = ["Aug 2026", "Sep 2026", "Oct 2026"];
export const initialActivityPayments: ActivityPayment[] = active.slice(0, 12).flatMap((s, i) =>
  months.map((m, mi) => ({ id: `${s.id}-a${mi}`, studentName: s.name, activity: activities[i % activities.length] as string, month: m, amount: [2000, 1500, 1200, 2500, 1000][i % 5] as number })),
);

export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
