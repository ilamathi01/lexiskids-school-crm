// Browser-local expense records so entries (and their bill references) survive refreshes.
import { type Expense } from "@/data/staff";
import { demoExpenses } from "@/lib/demo-data";
import { hasLocalDemoSession } from "@/lib/local-demo";
import { apiRequest } from "@/api";

const KEY = "lexis-expenses-v1";

export async function loadExpenses(): Promise<Expense[]> {
  if (hasLocalDemoSession()) {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        localStorage.setItem(KEY, JSON.stringify(demoExpenses));
        return demoExpenses;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as Expense[]) : demoExpenses;
    } catch {
      return demoExpenses;
    }
  }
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

export async function saveExpenses(list: Expense[]): Promise<void> {
  if (!hasLocalDemoSession()) {
    throw new Error("Use createExpense/updateExpense/deleteExpense for production mutations.");
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage full or unavailable — keep the in-memory list only.
  }
}

export async function createExpense(expense: Expense): Promise<Expense> {
  if (hasLocalDemoSession()) {
    const raw = localStorage.getItem(KEY);
    let current = demoExpenses;
    try {
      const parsed = raw ? JSON.parse(raw) : demoExpenses;
      if (Array.isArray(parsed)) current = parsed as Expense[];
    } catch {
      current = demoExpenses;
    }
    await saveExpenses([expense, ...current]);
    return expense;
  }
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
