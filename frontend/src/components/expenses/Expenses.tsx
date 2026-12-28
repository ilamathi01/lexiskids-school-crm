
import { useEffect, useState } from "react";
import { Download, Pencil, Paperclip, Trash2, Upload } from "lucide-react";
import {
  Card,
  Chip,
  Field,
  PageHeader,
  PrimaryButton,
  Sheet,
  inputCls,
} from "@/components/shell/ui";
import { expenseCategories, type Expense } from "@/data/staff";
import { paymentMethods, inr } from "@/data/fees";
import { fmtDate, todayIso } from "@/data/enquiries";
import {
  loadExpenses,
  saveExpenses,
  fetchExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} from "@/lib/expense-store";
import {
  billKind,
  getExpenseBillUrl,
  uploadExpenseBill,
  deleteExpenseBill,
} from "@/lib/expense-attachments";

const EXPENSES_UPDATED_EVENT = "lexis-expenses-updated";

export function ExpensesModule({ demo = false }: { demo?: boolean }) {
  const [list, setList] = useState<Expense[]>(() =>
    demo ? loadExpenses() : [],
  );
  const [loading, setLoading] = useState(!demo);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [viewing, setViewing] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState<Expense | null>(null);
  const [cat, setCat] = useState("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  useEffect(() => {
    if (demo) {
      setList(loadExpenses());
      setLoading(false);
      setError("");
      return;
    }

    const controller = new AbortController();

    setLoading(true);
    setError("");

    fetchExpenses(controller.signal)
      .then((expenses) => {
        if (!controller.signal.aborted) {
          setList(expenses);
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load expenses.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [demo]);

  const shown = list
    .filter(
      (expense) =>
        (cat === "All" || expense.category === cat) &&
        (!from || expense.date >= from) &&
        (!to || expense.date <= to),
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const total = shown.reduce(
    (sum, expense) => sum + expense.amount,
    0,
  );

  const addExpense = async (expense: Expense) => {
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      if (demo) {
        const next = expense.id.startsWith("demo-") && list.some((item) => item.id === expense.id)
          ? list.map((item) => item.id === expense.id ? expense : item)
          : [expense, ...list];
        saveExpenses(next);
        setList(next);
      } else {
        const saved = expense.id ? await updateExpense(expense) : await createExpense(expense);
        setList((current) => expense.id
          ? current.map((item) => item.id === saved.id ? saved : item)
          : [saved, ...current]);
      }

      window.dispatchEvent(new Event(EXPENSES_UPDATED_EVENT));
      setAdding(false);
      setEditing(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save expense.",
      );
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const removeExpense = async (expense: Expense) => {
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      if (demo) {
        const next = list.filter(
          (item) => item.id !== expense.id,
        );

        saveExpenses(next);
        setList(next);
      } else {
        await deleteExpense(expense.id);

        setList((current) =>
          current.filter((item) => item.id !== expense.id),
        );
      }

      window.dispatchEvent(new Event(EXPENSES_UPDATED_EVENT));

      setDeleting(null);

      if (viewing?.id === expense.id) {
        setViewing(null);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not delete expense.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Expenses"
        action={
          <PrimaryButton
            onClick={() => setAdding(true)}
            disabled={loading || saving}
          >
            + Add Expense
          </PrimaryButton>
        }
      />

      <div className="page-content space-y-3 pt-3">
        {error && (
          <p className="rounded-[12px] bg-pending-soft px-3 py-2 text-[12px] font-semibold text-pending">
            {error}
          </p>
        )}

        <Card className="flex items-center justify-between p-4">
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Total expenses
            </p>

            <p className="text-[26px] font-bold leading-tight text-ink">
              {inr(total)}
            </p>
          </div>

          <span className="rounded-full bg-pending-soft px-3 py-1 text-[11px] font-semibold text-pending">
            {shown.length} entries
          </span>
        </Card>

        <div className="grid grid-cols-2 gap-2">
          <Field t="From">
            <input
              type="date"
              className={inputCls}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </Field>

          <Field t="To">
            <input
              type="date"
              className={inputCls}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </Field>
        </div>

        <div className="filter-strip flex gap-2 overflow-x-auto pb-1">
          {["All", ...expenseCategories].map((category) => (
            <Chip
              key={category}
              active={cat === category}
              onClick={() => setCat(category)}
            >
              {category}
            </Chip>
          ))}
        </div>

        <div className="record-grid gap-2.5">
          {loading && (
            <p className="py-6 text-center text-[13px] text-muted-foreground">
              Loading expenses…
            </p>
          )}

          {!loading &&
            shown.map((expense) => (
              <Card
                key={expense.id}
                className="flex items-center gap-3 p-3"
              >
                <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-[10px] bg-pending-soft text-pending">
                  <span className="text-sm font-bold leading-none">
                    {fmtDate(expense.date).split(" ")[0]}
                  </span>

                  <span className="text-[8.5px] font-bold uppercase">
                    {fmtDate(expense.date).split(" ")[1]}
                  </span>
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-ink">
                    {expense.description || expense.category}
                  </p>

                  <p className="truncate text-[11px] text-muted-foreground">
                    {expense.category} · {expense.method}
                    {expense.vendor ? ` · ${expense.vendor}` : ""}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-[13px] font-bold text-ink">
                    {inr(expense.amount)}
                  </p>

                  <div className="ml-auto mt-0.5 flex justify-end gap-1">
                    {expense.billPath && (
                      <button
                        type="button"
                        onClick={() => setViewing(expense)}
                        aria-label={`Open attached bill for ${expense.description || expense.category}`}
                        className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <Paperclip className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setEditing(expense)}
                      disabled={saving}
                      aria-label={`Edit expense ${expense.description || expense.category}`}
                      className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleting(expense)}
                      disabled={saving}
                      aria-label={`Delete expense ${expense.description || expense.category}`}
                      className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-expense-soft hover:text-expense focus-visible:outline-2 focus-visible:outline-expense"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}

          {!loading && shown.length === 0 && (
            <p className="py-6 text-center text-[13px] text-muted-foreground">
              No expenses for this filter.
            </p>
          )}
        </div>
      </div>

      {adding && (
        <ExpenseForm
          demo={demo}
          onClose={() => setAdding(false)}
          onSave={addExpense}
          saving={saving}
        />
      )}

      {editing && (
        <ExpenseForm
          demo={demo}
          initialExpense={editing}
          onClose={() => setEditing(null)}
          onSave={addExpense}
          saving={saving}
        />
      )}

      {viewing && (
        <BillPreview
          expense={viewing}
          onClose={() => setViewing(null)}
        />
      )}

      {deleting && (
        <Sheet
          title="Delete expense?"
          onClose={() => !saving && setDeleting(null)}
        >
          <p className="text-[13px] text-ink">
            Delete{" "}
            <strong>
              {deleting.description || deleting.category}
            </strong>
            ? This removes the expense and its attached bill from the saved list.
          </p>

          <div className="flex gap-2">
            <PrimaryButton
              variant="ghost"
              className="flex-1"
              disabled={saving}
              onClick={() => setDeleting(null)}
            >
              Cancel
            </PrimaryButton>

            <button
              type="button"
              disabled={saving}
              onClick={() => void removeExpense(deleting)}
              className="h-11 flex-1 rounded-[12px] bg-expense text-[13px] font-bold text-white disabled:opacity-50"
            >
              {saving ? "Deleting…" : "Delete"}
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}

function BillPreview({
  expense,
  onClose,
}: {
  expense: Expense;
  onClose: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    getExpenseBillUrl(expense.billPath!)
      .then((downloadUrl) => {
        if (!cancelled) {
          setUrl(downloadUrl);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not open the attached file.",
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [expense.billPath]);

  const kind = billKind(
    expense.billName || expense.billPath || "",
  );

  return (
    <Sheet
      title={`Bill — ${expense.description || expense.category}`}
      onClose={onClose}
    >
      {loading && (
        <p className="py-10 text-center text-[13px] text-muted-foreground">
          Loading attachment…
        </p>
      )}

      {error && (
        <p className="rounded-[12px] bg-pending-soft px-3 py-2 text-[12px] font-semibold text-pending">
          {error}
        </p>
      )}

      {url && kind === "image" && (
        <img
          src={url}
          alt={`Bill for ${expense.description || expense.category}`}
          className="max-h-[55vh] w-full rounded-[12px] border border-border object-contain"
        />
      )}

      {url && kind === "pdf" && (
        <iframe
          src={url}
          title={`Bill PDF for ${expense.description || expense.category}`}
          className="h-[55vh] w-full rounded-[12px] border border-border bg-card"
        />
      )}

      {url && kind === "other" && (
        <p className="rounded-[12px] border border-border px-3 py-3 text-[12px] text-muted-foreground">
          This file type cannot be previewed here. Use Download to open it.
        </p>
      )}

      {url && (
        <a
          href={url}
          download={expense.billName || "bill"}
          target="_blank"
          rel="noreferrer"
          className="flex h-11 items-center justify-center gap-2 rounded-[12px] bg-primary text-[13px] font-bold text-primary-foreground"
        >
          <Download className="h-4 w-4" />
          Download
        </a>
      )}

      <PrimaryButton
        variant="ghost"
        className="w-full"
        onClick={onClose}
      >
        Close
      </PrimaryButton>
    </Sheet>
  );
}

function ExpenseForm({
  demo,
  onClose,
  onSave,
  saving,
  initialExpense,
}: {
  demo: boolean;
  onClose: () => void;
  onSave: (expense: Expense) => Promise<void>;
  saving: boolean;
  initialExpense?: Expense;
}) {
  const [f, setF] = useState({
    date: initialExpense?.date ?? todayIso(),
    category: initialExpense?.category ?? "Stationery",
    amount: initialExpense ? String(initialExpense.amount) : "",
    description: initialExpense?.description ?? "",
    vendor: initialExpense?.vendor ?? "",
    method: initialExpense?.method ?? "UPI",
    notes: initialExpense?.notes ?? "",
  });

  const [bill, setBill] = useState<File | null>(null);
  const [error, setError] = useState("");

  const amt = Number(f.amount) || 0;

  const set =
    (key: keyof typeof f) =>
    (ev: { target: { value: string } }) => {
      setF((current) => ({
        ...current,
        [key]: ev.target.value,
      }));
    };

  const save = async () => {
    if (!amt || saving) return;

    setError("");
    let newlyUploadedPath = "";

    try {
      let billPath = initialExpense?.billPath ?? "";
      let billName = initialExpense?.billName ?? "";

      if (bill && !demo) {
        newlyUploadedPath = await uploadExpenseBill("pending", bill);
        billPath = newlyUploadedPath;
        billName = bill.name;
      }

      const expense: Expense = {
        ...f,
        amount: amt,
        id: initialExpense?.id ?? (demo
          ? `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
          : ""),
        billPath,
        billName,
      };

      await onSave(expense);
    } catch (err) {
      if (newlyUploadedPath) {
        try { await deleteExpenseBill(newlyUploadedPath); } catch { /* retain original save error */ }
      }
      setError(
        err instanceof Error
          ? err.message
          : "Could not save the expense. Please try again.",
      );
    }
  };

  return (
    <Sheet title={initialExpense ? "Edit Expense" : "Add Expense"} onClose={onClose}>
      <div className="grid grid-cols-2 gap-2">
        <Field t="Amount (₹) *">
          <input
            className={inputCls}
            inputMode="numeric"
            autoFocus
            value={f.amount}
            onChange={(e) =>
              setF((current) => ({
                ...current,
                amount: e.target.value.replace(/\D/g, ""),
              }))
            }
          />
        </Field>

        <Field t="Date">
          <input
            className={inputCls}
            type="date"
            value={f.date}
            onChange={set("date")}
          />
        </Field>

        <Field t="Category">
          <select
            className={inputCls}
            value={f.category}
            onChange={set("category")}
          >
            {expenseCategories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </Field>

        <Field t="Payment method">
          <select
            className={inputCls}
            value={f.method}
            onChange={set("method")}
          >
            {paymentMethods.map((method) => (
              <option key={method}>{method}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field t="Description">
        <input
          className={inputCls}
          value={f.description}
          onChange={set("description")}
        />
      </Field>

      <Field t="Vendor">
        <input
          className={inputCls}
          value={f.vendor}
          onChange={set("vendor")}
        />
      </Field>

      <Field t="Bill">
        {demo ? (
          <p className="rounded-[12px] border border-border px-3 py-3 text-[12px] text-muted-foreground">
            Bill uploads are unavailable in demo mode.
          </p>
        ) : (
          <label className="flex h-11 cursor-pointer items-center gap-2 rounded-[12px] border border-dashed border-border px-3 text-[13px] text-muted-foreground">
            <Upload className="h-4 w-4" />

            <span className="truncate">
              {bill ? bill.name : "Upload bill photo / PDF"}
            </span>

            <input
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={(e) =>
                setBill(e.target.files?.[0] ?? null)
              }
            />
          </label>
        )}
      </Field>

      <Field t="Notes">
        <input
          className={inputCls}
          value={f.notes}
          onChange={set("notes")}
          placeholder="Optional"
        />
      </Field>

      {error && (
        <p className="rounded-[12px] bg-pending-soft px-3 py-2 text-[12px] font-semibold text-pending">
          {error}
        </p>
      )}

      <PrimaryButton
        className={`w-full ${amt && !saving ? "" : "opacity-50"}`}
        disabled={!amt || saving}
        onClick={() => void save()}
      >
        {saving ? "Saving…" : initialExpense ? "Update Expense" : "Save Expense"}
      </PrimaryButton>
    </Sheet>
  );
}
