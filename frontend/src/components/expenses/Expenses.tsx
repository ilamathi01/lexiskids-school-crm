import { useCallback, useEffect, useState } from "react";
import { Download, Paperclip, Upload } from "lucide-react";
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
import { createExpense, loadExpenses } from "@/lib/expense-store";
import { billKind, getExpenseBillUrl, uploadExpenseBill } from "@/lib/expense-attachments";

export function ExpensesModule() {
  const [list, setList] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [adding, setAdding] = useState(false);
  const [viewing, setViewing] = useState<Expense | null>(null);
  const [cat, setCat] = useState("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const shown = list
    .filter(
      (e) =>
        (cat === "All" || e.category === cat) && (!from || e.date >= from) && (!to || e.date <= to),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const total = shown.reduce((a, e) => a + e.amount, 0);

  const refresh = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setList(await loadExpenses());
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load expenses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addExpense = async (e: Expense) => {
    const saved = await createExpense(e);
    setList((current) => [saved, ...current]);
    setAdding(false);
  };

  return (
    <>
      <PageHeader
        title="Expenses"
        action={
          <PrimaryButton disabled={loading || Boolean(loadError)} onClick={() => setAdding(true)}>
            + Add Expense
          </PrimaryButton>
        }
      />
      <div className="page-content space-y-3 pt-3">
        {loading && (
          <p role="status" className="text-[13px] text-muted-foreground">
            Loading expenses…
          </p>
        )}
        {loadError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-[12px] bg-pending-soft p-3 text-[12px] text-pending"
          >
            <span>Could not load expenses: {loadError}</span>
            <button
              type="button"
              className="shrink-0 font-bold underline"
              onClick={() => void refresh()}
            >
              Retry
            </button>
          </div>
        )}
        {!loading && !loadError && (
          <Card className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Total expenses</p>
              <p className="text-[26px] font-bold leading-tight text-ink">{inr(total)}</p>
            </div>
            <span className="rounded-full bg-pending-soft px-3 py-1 text-[11px] font-semibold text-pending">
              {shown.length} entries
            </span>
          </Card>
        )}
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
          {["All", ...expenseCategories].map((c) => (
            <Chip key={c} active={cat === c} onClick={() => setCat(c)}>
              {c}
            </Chip>
          ))}
        </div>
        <div className="record-grid gap-2.5">
          {!loading &&
            !loadError &&
            shown.map((e) => (
              <Card key={e.id} className="flex items-center gap-3 p-3">
                <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-[10px] bg-pending-soft text-pending">
                  <span className="text-sm font-bold leading-none">
                    {fmtDate(e.date).split(" ")[0]}
                  </span>
                  <span className="text-[8.5px] font-bold uppercase">
                    {fmtDate(e.date).split(" ")[1]}
                  </span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-ink">
                    {e.description || e.category}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {e.category} · {e.method}
                    {e.vendor ? ` · ${e.vendor}` : ""}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[13px] font-bold text-ink">{inr(e.amount)}</p>
                  {e.billPath && (
                    <button
                      type="button"
                      onClick={() => setViewing(e)}
                      aria-label={`Open attached bill for ${e.description || e.category}`}
                      className="ml-auto mt-0.5 grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <Paperclip className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </Card>
            ))}
          {!loading && !loadError && shown.length === 0 && list.length === 0 && (
            <p className="py-6 text-center text-[13px] text-muted-foreground">
              No expenses have been recorded yet.
            </p>
          )}
          {!loading && !loadError && shown.length === 0 && list.length > 0 && (
            <p className="py-6 text-center text-[13px] text-muted-foreground">
              No expenses match the selected filters.
            </p>
          )}
        </div>
      </div>
      {adding && <ExpenseForm onClose={() => setAdding(false)} onSave={addExpense} />}
      {viewing && <BillPreview expense={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}

function BillPreview({ expense, onClose }: { expense: Expense; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getExpenseBillUrl(expense.billPath!)
      .then((u) => {
        if (!cancelled) {
          setUrl(u);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not open the attached file.");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [expense.billPath]);

  const kind = billKind(expense.billName || expense.billPath || "");

  return (
    <Sheet title={`Bill — ${expense.description || expense.category}`} onClose={onClose}>
      {loading && (
        <p className="py-10 text-center text-[13px] text-muted-foreground">Loading attachment…</p>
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
          <Download className="h-4 w-4" /> Download
        </a>
      )}
      <PrimaryButton variant="ghost" className="w-full" onClick={onClose}>
        Close
      </PrimaryButton>
    </Sheet>
  );
}

function ExpenseForm({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (e: Expense) => Promise<void>;
}) {
  const [f, setF] = useState({
    date: todayIso(),
    category: "Stationery",
    amount: "",
    description: "",
    vendor: "",
    method: "UPI",
    notes: "",
  });
  const [bill, setBill] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (ev: { target: { value: string } }) =>
    setF({ ...f, [k]: ev.target.value });
  const amt = Number(f.amount) || 0;

  const save = async () => {
    if (saving) return;
    const errors: Record<string, string> = {};
    if (!f.amount || amt <= 0) errors.amount = "Enter an amount greater than zero.";
    if (!f.date) errors.date = "Select an expense date.";
    if (!f.category.trim()) errors.category = "Select an expense category.";
    if (!f.method.trim()) errors.method = "Select a payment method.";
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    setSaving(true);
    setError("");
    const id = `X${Date.now() % 100000}`;
    try {
      let billPath = "";
      let billName = "";
      if (bill) {
        billPath = await uploadExpenseBill(bill);
        billName = bill.name;
      }
      await onSave({ ...f, amount: amt, id, billPath, billName });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload the bill. Please try again.");
      setSaving(false);
    }
  };
  const update = (key: keyof typeof f) => (ev: { target: { value: string } }) => {
    setF((current) => ({ ...current, [key]: ev.target.value }));
    setFieldErrors((current) => ({ ...current, [key]: "" }));
  };
  const fieldId = (name: string) => `expense-${name}`;
  const fieldA11y = (name: string) => ({
    id: fieldId(name),
    "aria-invalid": Boolean(fieldErrors[name]),
    "aria-describedby": fieldErrors[name] ? `${fieldId(name)}-error` : undefined,
  });

  return (
    <Sheet title="Add Expense" onClose={() => !saving && onClose()}>
      <div className="grid grid-cols-2 gap-2">
        <Field t="Amount (₹) *" error={fieldErrors.amount} errorId={`${fieldId("amount")}-error`}>
          <input
            className={inputCls}
            inputMode="numeric"
            autoFocus
            {...fieldA11y("amount")}
            value={f.amount}
            onChange={(e) => {
              setF({ ...f, amount: e.target.value.replace(/\D/g, "") });
              setFieldErrors((current) => ({ ...current, amount: "" }));
            }}
          />
        </Field>
        <Field t="Date *" error={fieldErrors.date} errorId={`${fieldId("date")}-error`}>
          <input
            className={inputCls}
            type="date"
            {...fieldA11y("date")}
            value={f.date}
            onChange={update("date")}
          />
        </Field>
        <Field t="Category *" error={fieldErrors.category} errorId={`${fieldId("category")}-error`}>
          <select
            className={inputCls}
            {...fieldA11y("category")}
            value={f.category}
            onChange={update("category")}
          >
            {expenseCategories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field
          t="Payment method *"
          error={fieldErrors.method}
          errorId={`${fieldId("method")}-error`}
        >
          <select
            className={inputCls}
            {...fieldA11y("method")}
            value={f.method}
            onChange={update("method")}
          >
            {paymentMethods.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field t="Description">
        <input className={inputCls} value={f.description} onChange={set("description")} />
      </Field>
      <Field t="Vendor">
        <input className={inputCls} value={f.vendor} onChange={set("vendor")} />
      </Field>
      <Field t="Bill">
        <label className="flex h-11 cursor-pointer items-center gap-2 rounded-[12px] border border-dashed border-border px-3 text-[13px] text-muted-foreground">
          <Upload className="h-4 w-4" />
          <span className="truncate">{bill ? bill.name : "Upload bill photo / PDF"}</span>
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.gif,.webp,.pdf"
            className="hidden"
            onChange={(e) => setBill(e.target.files?.[0] ?? null)}
          />
        </label>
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
      <PrimaryButton disabled={saving} className="w-full disabled:opacity-50" onClick={save}>
        {saving ? "Saving…" : "Save Expense"}
      </PrimaryButton>
    </Sheet>
  );
}
