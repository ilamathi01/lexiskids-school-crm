import { initialExpenses, type Expense } from "@/data/staff";
import { apiFetch } from "@/lib/session";

const KEY = "lexis-expenses-v1";

type BackendExpense = {
  id: number;
  amount: number | string;
  billPath?: string | null;
  billName?: string | null;
  category: string;
  description?: string | null;
  expenseDate: string;
  notes?: string | null;
  paymentMethod?: string | null;
  vendor?: string | null;
};

function toFrontendExpense(row: BackendExpense): Expense {
  return {
    id: String(row.id),
    date: row.expenseDate,
    category: row.category,
    amount: Number(row.amount),
    description: row.description ?? "",
    vendor: row.vendor ?? "",
    method: row.paymentMethod ?? "",
    billName: row.billName ?? "",
    billPath: row.billPath ?? "",
    notes: row.notes ?? "",
  };
}

function toBackendPayload(expense: Expense) {
  return {
    amount: expense.amount,
    category: expense.category,
    expenseDate: expense.date,
    description: expense.description,
    vendor: expense.vendor,
    paymentMethod: expense.method,
    billName: expense.billName,
    billPath: expense.billPath ?? "",
    notes: expense.notes,
  };
}

// Demo mode only: browser-local records.
export function loadExpenses(): Expense[] {
  try {
    const raw = localStorage.getItem(KEY);

    if (!raw) return initialExpenses;

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) return initialExpenses;

    return parsed as Expense[];
  } catch {
    return initialExpenses;
  }
}

export function saveExpenses(list: Expense[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Keep the in-memory list if storage is unavailable.
  }
}

async function expenseError(response: Response, fallback: string): Promise<Error> {
  const body = await response.json().catch(() => null);
  if (body && typeof body === "object") {
    const msg =
      ("message" in body && typeof body.message === "string" && body.message) ||
      ("error" in body && typeof body.error === "string" && body.error);
    if (msg) return new Error(msg);
  }
  return new Error(`${fallback} (${response.status}).`);
}

// Production: PostgreSQL through Spring Boot.
export async function fetchExpenses(signal?: AbortSignal): Promise<Expense[]> {
  const response = await apiFetch("/api/expenses", signal ? { signal } : undefined);

  if (!response.ok) {
    throw await expenseError(response, "Could not load expenses");
  }

  const rows = (await response.json()) as BackendExpense[];

  return rows.map(toFrontendExpense);
}

export async function createExpense(expense: Expense): Promise<Expense> {
  const response = await apiFetch("/api/expenses", {
    method: "POST",
    body: JSON.stringify(toBackendPayload(expense)),
  });

  if (!response.ok) {
    throw await expenseError(response, "Could not save expense");
  }

  return toFrontendExpense((await response.json()) as BackendExpense);
}

export async function updateExpense(expense: Expense): Promise<Expense> {
  if (!/^\d+$/.test(expense.id)) throw new Error("Invalid database expense ID.");
  const response = await apiFetch(`/api/expenses/${encodeURIComponent(expense.id)}`, {
    method: "PUT",
    body: JSON.stringify(toBackendPayload(expense)),
  });
  if (!response.ok) throw await expenseError(response, "Could not update expense");
  return toFrontendExpense((await response.json()) as BackendExpense);
}

export async function deleteExpense(id: string): Promise<void> {
  if (!/^\d+$/.test(id)) {
    throw new Error("Invalid database expense ID.");
  }

  const response = await apiFetch(`/api/expenses/${encodeURIComponent(id)}`, { method: "DELETE" });

  if (!response.ok) {
    throw await expenseError(response, "Could not delete expense");
  }
}
