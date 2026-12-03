import { type Expense } from "@/data/staff";
import { apiRequest } from "@/api";

type ExpenseApiRecord = {
  id: number | string;
  expenseDate?: string | null;
  date?: string | null;
  category?: string | null;
  amount?: number | string | null;
  description?: string | null;
  vendor?: string | null;
  paymentMethod?: string | null;
  method?: string | null;
  billName?: string | null;
  notes?: string | null;
  billPath?: string | null;
};

export async function loadExpenses(): Promise<Expense[]> {
  const rows = await apiRequest<ExpenseApiRecord[]>("/expenses");
  return rows.map((row) => ({
    id: String(row.id),
    date: String(row.expenseDate ?? row.date ?? ""),
    category: String(row.category ?? "Miscellaneous"),
    amount: Number(row.amount ?? 0),
    description: String(row.description ?? ""),
    vendor: String(row.vendor ?? ""),
    method: String(row.paymentMethod ?? row.method ?? "Cash"),
    billName: String(row.billName ?? ""),
    notes: String(row.notes ?? ""),
    ...(typeof row.billPath === "string" ? { billPath: row.billPath } : {}),
  }));
}

export async function createExpense(expense: Expense): Promise<Expense> {
  const row = await apiRequest<ExpenseApiRecord>("/expenses", {
    method: "POST",
    body: JSON.stringify({
      amount: expense.amount,
      category: expense.category,
      description: expense.description,
      expenseDate: expense.date,
      notes: expense.notes,
      paymentMethod: expense.method,
      vendor: expense.vendor,
      billPath: expense.billPath,
      billName: expense.billName,
    }),
  });
  return {
    ...expense,
    id: String(row.id),
  };
}
