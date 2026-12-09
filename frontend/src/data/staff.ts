// Mock data layer — replace with database queries later.
import { isoOffset } from "./enquiries";

export const expenseCategories = [
  "Salary",
  "Rent",
  "EB",
  "Internet",
  "Maintenance",
  "Stationery",
  "Classroom materials",
  "Toys",
  "Snacks",
  "Marketing",
  "Events",
  "Printing",
  "Cleaning",
  "Repairs",
  "Miscellaneous",
] as const;

export type Expense = {
  id: string;
  date: string;
  category: string;
  amount: number;
  description: string;
  vendor: string;
  method: string;
  billName: string;
  notes: string;
  /** Storage path of the uploaded bill in the expense-bills bucket (empty when no real file). */
  billPath?: string;
};

const exp: [number, string, number, string, string, string][] = [
  [-1, "Snacks", 2450, "Weekly fruit & biscuits", "Fresh Mart", "UPI"],
  [-2, "Stationery", 1820, "Crayons, chart paper", "Sri Balaji Stores", "Cash"],
  [-3, "EB", 6340, "Electricity bill Sep", "TANGEDCO", "Bank transfer"],
  [-4, "Internet", 999, "Broadband monthly", "ACT Fibernet", "UPI"],
  [-5, "Rent", 35000, "Building rent Oct", "Mr. Raghavan", "Bank transfer"],
  [-6, "Toys", 3200, "Play Group blocks set", "Toy Kingdom", "Card"],
  [-8, "Cleaning", 1500, "Housekeeping supplies", "CleanPro", "Cash"],
  [-9, "Marketing", 4500, "Instagram ads", "Meta", "Card"],
  [-11, "Repairs", 2800, "AC servicing", "Cool Care", "UPI"],
  [-13, "Printing", 1240, "Admission brochures", "Print Point", "UPI"],
  [-15, "Events", 6200, "Navratri decorations", "Party Hub", "Cash"],
  [-18, "Classroom materials", 3000, "Montessori kits", "EduKit", "Bank transfer"],
  [-21, "Maintenance", 4000, "Plumbing work", "Kumar Services", "Cash"],
];
export const initialExpenses: Expense[] = exp.map(
  ([d, category, amount, description, vendor, method], i) => ({
    id: `X${i + 1}`,
    date: isoOffset(d),
    category,
    amount,
    description,
    vendor,
    method,
    billName: i % 3 ? "bill.jpg" : "",
    notes: "",
  }),
);

export type Staff = {
  id: string;
  name: string;
  role: string;
  phone: string;
  joined: string;
  basic: number;
  status: "Active" | "Inactive";
  present: number;
  absent: number;
  leave: number;
  late: number;
  advance: number;
  bonus: number;
  paid: boolean;
  leaves: {
    from: string;
    to: string;
    type: string;
    reason: string;
    status: "Approved" | "Pending";
  }[];
};

export const workingDays = 26;
const st = [];
export const initialStaff: Staff[] = [];

export const staffStatuses = ["Present", "Absent", "Leave", "Late"] as const;

/** Simple salary: loss-of-pay for absent days. Net = Basic − Deductions − Advance + Bonus */
export function salaryOf(s: Staff) {
  const deductions = Math.round((s.basic / workingDays) * s.absent);
  return { deductions, net: s.basic - deductions - s.advance + s.bonus };
}
