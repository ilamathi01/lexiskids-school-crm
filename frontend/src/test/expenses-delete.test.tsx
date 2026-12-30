import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Expense } from "@/data/staff";
import { ExpensesModule } from "@/components/expenses/Expenses";
import { loadExpenses } from "@/lib/expense-store";

vi.mock("@/lib/expense-attachments", () => ({
  billKind: () => "other",
  getExpenseBillUrl: vi.fn(),
  uploadExpenseBill: vi.fn(),
}));

const sample: Expense = {
  id: "X-TEST-1",
  date: "2026-12-10",
  category: "Stationery",
  amount: 500,
  description: "Notebooks",
  vendor: "Local shop",
  method: "Cash",
  billName: "",
  notes: "",
};

describe("Expense deletion", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("lexis-expenses-v1", JSON.stringify([sample]));
  });
  afterEach(cleanup);

  it("removes only after confirmation and persists the change", () => {
    render(<ExpensesModule demo />);

    fireEvent.click(screen.getByRole("button", { name: "Delete expense Notebooks" }));
    const dialog = screen.getByRole("dialog", { name: "Delete expense?" });
    expect(loadExpenses()).toHaveLength(1);

    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

    expect(screen.queryByText("Notebooks")).not.toBeInTheDocument();
    expect(loadExpenses()).toHaveLength(0);
  });

  it("keeps the expense when the deletion is cancelled", () => {
    render(<ExpensesModule demo />);

    fireEvent.click(screen.getByRole("button", { name: "Delete expense Notebooks" }));
    const dialog = screen.getByRole("dialog", { name: "Delete expense?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.getByText("Notebooks")).toBeInTheDocument();
    expect(loadExpenses()).toHaveLength(1);
  });
});
