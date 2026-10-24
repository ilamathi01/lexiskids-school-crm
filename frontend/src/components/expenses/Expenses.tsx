import { useState } from "react";
import { Paperclip, Upload } from "lucide-react";
import { Card, Chip, Field, PageHeader, PrimaryButton, Sheet, inputCls } from "@/components/shell/ui";
import { expenseCategories, initialExpenses, type Expense } from "@/data/staff";
import { paymentMethods, inr } from "@/data/fees";
import { fmtDate, todayIso } from "@/data/enquiries";

export function ExpensesModule() {
  const [list, setList] = useState(initialExpenses);
  const [adding, setAdding] = useState(false);
  const [cat, setCat] = useState("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const shown = list
    .filter((e) => (cat === "All" || e.category === cat) && (!from || e.date >= from) && (!to || e.date <= to))
    .sort((a, b) => b.date.localeCompare(a.date));
  const total = shown.reduce((a, e) => a + e.amount, 0);

  return (
    <>
      <PageHeader title="Expenses" action={<PrimaryButton onClick={() => setAdding(true)}>+ Add Expense</PrimaryButton>} />
      <div className="page-content space-y-3 pt-3">
        <Card className="flex items-center justify-between p-4">
          <div><p className="text-[11px] font-medium text-muted-foreground">Total expenses</p><p className="text-[26px] font-bold leading-tight text-ink">{inr(total)}</p></div>
          <span className="rounded-full bg-pending-soft px-3 py-1 text-[11px] font-semibold text-pending">{shown.length} entries</span>
        </Card>
        <div className="grid grid-cols-2 gap-2">
          <Field t="From"><input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field t="To"><input type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        </div>
        <div className="filter-strip flex gap-2 overflow-x-auto pb-1">
          {["All", ...expenseCategories].map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}
        </div>
        <div className="record-grid gap-2.5">
          {shown.map((e) => (
            <Card key={e.id} className="flex items-center gap-3 p-3">
              <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-[10px] bg-pending-soft text-pending">
                <span className="text-sm font-bold leading-none">{fmtDate(e.date).split(" ")[0]}</span>
                <span className="text-[8.5px] font-bold uppercase">{fmtDate(e.date).split(" ")[1]}</span>
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-bold text-ink">{e.description || e.category}</p>
                <p className="truncate text-[11px] text-muted-foreground">{e.category} · {e.method}{e.vendor ? ` · ${e.vendor}` : ""}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[13px] font-bold text-ink">{inr(e.amount)}</p>
                {e.billName && <Paperclip className="ml-auto mt-0.5 h-3.5 w-3.5 text-muted-foreground" aria-label="Bill attached" />}
              </div>
            </Card>
          ))}
          {shown.length === 0 && <p className="py-6 text-center text-[13px] text-muted-foreground">No expenses for this filter.</p>}
        </div>
      </div>
      {adding && <ExpenseForm onClose={() => setAdding(false)} onSave={(e) => { setList([e, ...list]); setAdding(false); }} />}
    </>
  );
}

function ExpenseForm({ onClose, onSave }: { onClose: () => void; onSave: (e: Expense) => void }) {
  const [f, setF] = useState({ date: todayIso(), category: "Stationery", amount: "", description: "", vendor: "", method: "UPI", billName: "", notes: "" });
  const set = (k: keyof typeof f) => (ev: { target: { value: string } }) => setF({ ...f, [k]: ev.target.value });
  const amt = Number(f.amount) || 0;
  return (
    <Sheet title="Add Expense" onClose={onClose}>
      <div className="grid grid-cols-2 gap-2">
        <Field t="Amount (₹) *"><input className={inputCls} inputMode="numeric" autoFocus value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value.replace(/\D/g, "") })} /></Field>
        <Field t="Date"><input className={inputCls} type="date" value={f.date} onChange={set("date")} /></Field>
        <Field t="Category"><select className={inputCls} value={f.category} onChange={set("category")}>{expenseCategories.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field t="Payment method"><select className={inputCls} value={f.method} onChange={set("method")}>{paymentMethods.map((m) => <option key={m}>{m}</option>)}</select></Field>
      </div>
      <Field t="Description"><input className={inputCls} value={f.description} onChange={set("description")} /></Field>
      <Field t="Vendor"><input className={inputCls} value={f.vendor} onChange={set("vendor")} /></Field>
      <Field t="Bill">
        <label className="flex h-11 cursor-pointer items-center gap-2 rounded-[12px] border border-dashed border-border px-3 text-[13px] text-muted-foreground">
          <Upload className="h-4 w-4" /><span className="truncate">{f.billName || "Upload bill photo / PDF"}</span>
          <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => setF({ ...f, billName: e.target.files?.[0]?.name ?? "" })} />
        </label>
      </Field>
      <Field t="Notes"><input className={inputCls} value={f.notes} onChange={set("notes")} placeholder="Optional" /></Field>
      <PrimaryButton className={`w-full ${amt ? "" : "opacity-50"}`} onClick={() => amt && onSave({ ...f, amount: amt, id: `X${Date.now() % 100000}` })}>Save Expense</PrimaryButton>
    </Sheet>
  );
}
