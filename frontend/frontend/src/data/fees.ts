import { initialStudents } from "./students";

export const terms = ["Term 1", "Term 2", "Term 3", "Annual"] as const;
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

// TODO: 
const dues: Record<Term, string> = {
  "Term 1": "10/06/2026",
  "Term 2": "10/10/2026",
  "Term 3": "10/01/2027",
  "Annual": "10/06/2026",
};
const active = initialStudents.filter((s) => s.status === "Active");

// ---------------------------------------------------------------
// Client sheet row -> FeeRecord
//   total    = Base Fee + Application Fee
//   discount = Discount
//   
// ---------------------------------------------------------------
const fee = (
  no: number, studentId: string, term: Term,
  base: number, appFee: number, discount: number, isPaid: boolean,
): FeeRecord => {
  const s = initialStudents.find((x) => x.id === studentId);
  if (!s) throw new Error(`fees.ts: student ${studentId} `);
  const total = base + appFee;
  return {
    id: String(no), studentId, studentName: s.name, className: s.className,
    term, dueDate: dues[term], total, discount,
    paid: isPaid ? total - discount : 0,
  };
};

//   sheet no,  studentId,  term,     base,  app,  disc, paid?
export const initialFees: FeeRecord[] = [
  fee(202601, "S202603", "Term 1", 24000, 4000, 2500, true),  // Monika S
  fee(202602, "S202602", "Term 1", 21000, 0,    1000, true),  // T.A Dhruvesh Aadhiv
  fee(202603, "S202610", "Term 1", 21000, 4000, 0,    true),  // Tulasi
  fee(202604, "S202601", "Term 1", 20000, 4000, 0,    true),  // Dev
  fee(202605, "S202607", "Term 1", 21000, 4000, 0,    true),  // Jhanvi
  fee(202606, "S202607", "Term 2", 10000, 0,    0,    true),  // Jhanvi
  fee(202607, "S202608", "Term 1", 21000, 0,    8500, true),  // Manjunadh
  fee(202608, "S202609", "Term 2", 10000, 1000, 0,    true),  // Diyazhini K
  fee(202609, "S202601", "Term 2", 10000, 0,    0,    true),  // Dev
  fee(202610, "S202606", "Annual", 41000, 0,    1000, true),  // Aadhiran
  fee(202611, "S202605", "Annual", 41000, 0,    1000, true),  // Aadhira
  fee(202612, "S202603", "Term 2", 12000, 0,    0,    false), // Monika S (Overdue)
  fee(202613, "S202602", "Term 2", 10000, 0,    0,    false), // T.A Dhruvesh Aadhiv (Pending)
];

// Daycare
export const daycareRates = { hourly: 100, saturday: 200, holiday: 300, snacks: 50 };
export type DayType = "Weekday" | "Saturday" | "Holiday";
export type DaycareDay = { date: string; checkIn: string; checkOut: string; type: DayType; snacks: boolean };

export const toMinutes = (t: string) => { const [h, m] = t.split(":").map(Number); return (h ?? 0) * 60 + (m ?? 0); };
export const hoursBetween = (a: string, b: string) => Math.max(0, (toMinutes(b) - toMinutes(a)) / 60);
export const fmtTime = (t: string) => { const [h = 0, m = 0] = t.split(":").map(Number); return `${String(((h + 11) % 12) + 1).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

const daycareKids = active.filter((s) => s.daycare).slice(0, 6);
const times = [["08:30", "17:30"], ["09:00", "16:00"], ["08:15", "18:00"], ["10:00", "14:30"]];
// NOTE: 
export const daycareLogs = daycareKids.map((s, k) => ({
  studentId: s.id,
  name: s.name,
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
// 
export const activities = ["Chess", "Keyboard/Piano", "Drawing", "Tuition", "Other"] as const;
export type ActivityPayment = { id: string; studentName: string; activity: string; month: string; amount: number };
export const months = ["Aug 2026", "Sep 2026", "Oct 2026"];
export const initialActivityPayments: ActivityPayment[] = active.slice(0, 12).flatMap((s, i) =>
  months.map((m, mi) => ({ id: `${s.id}-a${mi}`, studentName: s.name, activity: activities[i % activities.length] as string, month: m, amount: [2000, 1500, 1200, 2500, 1000][i % 5] as number })),
);

export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");