// Browser-local expense records so entries (and their bill references) survive refreshes.
import { initialExpenses, type Expense } from "@/data/staff";

const KEY = "lexis-expenses-v1";

export function loadExpenses(): Expense[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialExpenses;
    const parsed = JSON.parse(raw);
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
    // Storage full or unavailable — keep the in-memory list only.
  }
}
