import { type Expense } from "@/data/staff";
import { apiRequest } from "@/api";

export async function loadExpenses(): Promise<Expense[]> {
  const rows = await apiRequest<Array<Record<string, unknown>>>("/expenses");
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
    billPath: typeof row.billPath === "string" ? row.billPath : undefined,
  }));
}

export async function createExpense(expense: Expense): Promise<Expense> {
  const row = await apiRequest<Record<string, unknown>>("/expenses", {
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
    }),
  });
  return {
    ...expense,
    id: String(row.id),
  };
}
