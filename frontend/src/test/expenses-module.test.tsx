import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ExpensesModule } from "@/components/expenses/Expenses";
import { createExpense, loadExpenses } from "@/lib/expense-store";
import type { Expense } from "@/data/staff";

vi.mock("@/lib/expense-store", () => ({
  createExpense: vi.fn(),
  loadExpenses: vi.fn(),
}));
vi.mock("@/lib/expense-attachments", () => ({
  billKind: vi.fn(),
  getExpenseBillUrl: vi.fn(),
  uploadExpenseBill: vi.fn(),
}));

const expense: Expense = {
  id: "1",
  date: "2026-12-01",
  category: "Rent",
  amount: 500,
  description: "Office rent",
  vendor: "",
  method: "UPI",
  billName: "",
  notes: "",
};

describe("Expenses module", () => {
  beforeEach(() => {
    vi.mocked(loadExpenses).mockReset();
    vi.mocked(createExpense).mockReset();
  });

  afterEach(cleanup);

  it("shows a field-level amount error and locks saving until the request completes", async () => {
    vi.mocked(loadExpenses).mockResolvedValue([]);
    let finishSave!: (saved: Expense) => void;
    vi.mocked(createExpense).mockImplementation(
      () => new Promise<Expense>((resolve) => (finishSave = resolve)),
    );

    render(<ExpensesModule />);
    const addButton = await screen.findByRole("button", { name: "+ Add Expense" });
    await waitFor(() => expect(addButton).toBeEnabled());
    fireEvent.click(addButton);
    fireEvent.click(screen.getByRole("button", { name: "Save Expense" }));

    expect(screen.getByLabelText("Amount (₹) *", { exact: false })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByText("Enter an amount greater than zero.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Amount (₹) *", { exact: false }), {
      target: { value: "500" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Expense" }));
    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
    await waitFor(() => expect(createExpense).toHaveBeenCalledTimes(1));
    finishSave(expense);
    await waitFor(() => expect(screen.queryByText("Add Expense")).not.toBeInTheDocument());
  });

  it("surfaces load errors with retry and distinguishes truly empty data", async () => {
    vi.mocked(loadExpenses)
      .mockRejectedValueOnce(new Error("Service unavailable"))
      .mockResolvedValue([]);

    render(<ExpensesModule />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Service unavailable");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("No expenses have been recorded yet.")).toBeInTheDocument();
  });

  it("reports when filters match no expenses", async () => {
    vi.mocked(loadExpenses).mockResolvedValue([expense]);

    render(<ExpensesModule />);
    fireEvent.change(await screen.findByLabelText("From"), { target: { value: "2026-12-02" } });
    expect(await screen.findByText("No expenses match the selected filters.")).toBeInTheDocument();
  });
});
