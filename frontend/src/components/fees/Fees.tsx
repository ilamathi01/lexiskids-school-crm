import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ChevronRight, X, Receipt } from "lucide-react";
import { Avatar, Card, Chip, PageHeader, PrimaryButton } from "@/components/shell/ui";
import { careBalance, careTotals, useCareData } from "@/lib/daycare-store";
import { LinkedDaycareBills } from "./LinkedDaycareBills";
import { DaycarePaymentForm } from "./DaycarePaymentForm";
import { validateDaycareSettings } from "@/lib/daycare-payment";
import { apiRequest } from "@/api";
import { loadStudents } from "@/lib/student-store";

import {
  balanceOf,
  daycareRates,
  feeTypes,
  inr,
  paymentMethods,
  statusOf,
  type FeeRecord,
  type FeeType,
  type Payment,
} from "@/data/fees";

const field =
  "h-11 min-w-0 max-w-full w-full rounded-[12px] border border-border bg-card px-3 text-[13px] outline-none focus:border-primary";

const statusCls = {
  Paid: "bg-income-soft text-income",
  Partial: "bg-expense-soft text-expense",
  Pending: "bg-pending-soft text-pending",
};

function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center md:items-center"
      role="dialog"
      aria-label={title}
    >
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-ink/40" />

      <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-[20px] bg-card p-4 pb-6 md:rounded-[20px]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-ink">{title}</h2>

          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-11 w-11 place-items-center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3">{children}</div>
      </div>
    </div>
  );
}

function Label({ t, children }: { t: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">{t}</span>
      {children}
    </label>
  );
}

function Line({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div
      className={`flex justify-between gap-3 py-1 text-[13px] ${
        strong ? "border-t border-border pt-2 font-bold text-ink" : ""
      }`}
    >
      <span className={strong ? "" : "text-muted-foreground"}>{k}</span>

      <span className="font-semibold text-ink">{v}</span>
    </div>
  );
}

function Stat({ label, value, cls }: { label: string; value: string; cls: string }) {
  return (
    <div className={`rounded-[12px] px-2 py-2 text-center ${cls}`}>
      <p className="text-[13px] font-bold">{value}</p>
      <p className="text-[10px] font-semibold">{label}</p>
    </div>
  );
}

export function FeesModule({
  initialTab,
}: {
  initialTab?: string | undefined;
} = {}) {
  const [tab, setTab] = useState<"School" | "Daycare" | "Extra">(
    initialTab === "Daycare" || initialTab === "Extra" ? initialTab : "School",
  );

  return (
    <>
      <PageHeader title="Fees" />

      <div className="page-content space-y-3 pt-3">
        <div className="grid grid-cols-3 rounded-[12px] bg-muted p-1">
          {(
            [
              ["School", "School fees"],
              ["Daycare", "Daycare"],
              ["Extra", "Extra-curricular"],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`h-10 rounded-[10px] text-[12px] font-bold ${
                tab === k ? "bg-card text-primary shadow-card" : "text-muted-foreground"
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        {tab === "School" ? (
          <SchoolFees />
        ) : tab === "Daycare" ? (
          <DaycareBilling />
        ) : (
          <ExtraCurricular />
        )}
      </div>
    </>
  );
}

/* =====================================================
   SCHOOL FEES
===================================================== */

function SchoolFees() {
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [feeLoading, setFeeLoading] = useState(true);
  const [feeError, setFeeError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setFeeLoading(true);
        setFeeError("");

        const [rows, students] = await Promise.all([
          apiRequest<Array<Record<string, unknown>>>("/fees"),
          loadStudents(),
        ]);
        if (!active) return;
        const studentsById = new Map(students.map((student) => [student.id, student.name]));
        setFees(
          rows.map((row) => ({
            id: String(row.id),
            studentId: String(row.studentId),
            studentName: studentsById.get(String(row.studentId)) ?? `Student ${row.studentId}`,
            className: String(row.className ?? ""),
            feeStructureId: String(row.feeStructureId ?? ""),
            feeType: row.feeType as FeeType,
            dueDate: String(row.dueDate ?? ""),
            total: Number(row.totalAmount ?? 0),
            paid: Number(row.paidAmount ?? 0),
            discount: Number(row.discount ?? 0),
          })),
        );
      } catch (error) {
        if (active)
          setFeeError(error instanceof Error ? error.message : "Could not load fee records.");
      } finally {
        if (active) setFeeLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  const { data: care } = useCareData();

  const [feeType, setFeeType] = useState<FeeType | "All">("All");

  const [q, setQ] = useState("");

  const carePending = careTotals(
    care.visits.filter((v) => v.studentName.toLowerCase().includes(q.toLowerCase())),
  ).pending;

  const [open, setOpen] = useState<FeeRecord | null>(null);

  const [paying, setPaying] = useState<FeeRecord | "new" | null>(null);

  const [receipt, setReceipt] = useState<{
    p: Payment;
    f: FeeRecord;
  } | null>(null);

  const list = fees.filter(
    (f) =>
      (feeType === "All" || f.feeType === feeType) &&
      f.studentName.toLowerCase().includes(q.toLowerCase()),
  );

  const sum = (fn: (f: FeeRecord) => number) => list.reduce((a, f) => a + fn(f), 0);

  const save = async (p: Payment) => {
    const fee = fees.find((row) => row.id === p.feeId);
    const studentId = Number(p.studentId);
    const feeStructureId = Number(fee?.feeStructureId);
    if (
      !fee ||
      !Number.isSafeInteger(studentId) ||
      studentId <= 0 ||
      !Number.isSafeInteger(feeStructureId) ||
      feeStructureId <= 0
    ) {
      throw new Error("The selected fee record is not linked to valid backend records.");
    }

    try {
      setFeeError("");
      const saved = await apiRequest<Record<string, unknown>>("/fee-payments", {
        method: "POST",
        body: JSON.stringify({
          amount: p.amount,
          notes: p.notes,
          paymentDate: `${p.date}T12:00:00`,
          paymentMethod: p.method,
          receiptNumber: p.id,
          feeStructureId,
          studentId,
        }),
      });
      const payments = await apiRequest<Array<{ amount: number }>>(
        `/fee-payments/fee-structure/${feeStructureId}`,
      );
      const updated = {
        ...fee,
        paid: payments.reduce((total, payment) => total + Number(payment.amount ?? 0), 0),
      };
      setFees((current) => current.map((row) => (row.id === fee.id ? updated : row)));
      setPaying(null);
      setOpen(null);
      setReceipt({
        p: { ...p, id: String(saved.receiptNumber ?? saved.id ?? p.id) },
        f: updated,
      });
    } catch (error) {
      setFeeError(error instanceof Error ? error.message : "Could not save fee payment.");
      throw error;
    }
  };

  return (
    <>
      {feeLoading && (
        <p role="status" className="text-[13px] text-muted-foreground">
          Loading fees…
        </p>
      )}
      {feeError && (
        <p role="alert" className="rounded-[12px] bg-pending-soft p-3 text-[12px] text-pending">
          {feeError}
        </p>
      )}
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Collected" value={inr(sum((f) => f.paid))} cls="bg-income-soft text-income" />

        <Stat
          label="Discount"
          value={inr(sum((f) => f.discount))}
          cls="bg-primary-soft text-primary"
        />

        <Stat
          label="Balance"
          value={inr(sum(balanceOf) + carePending)}
          cls="bg-pending-soft text-pending"
        />
      </div>

      <div className="action-row gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search student"
          className={field}
        />

        <PrimaryButton onClick={() => setPaying("new")} className="shrink-0">
          Add Payment
        </PrimaryButton>
      </div>

      {/* FEE TYPE FILTER */}
      <div className="filter-strip flex gap-2 overflow-x-auto">
        {(["All", "Term 1", "Term 2", "Term 3", "Annual"] as const).map((t) => (
          <Chip key={t} active={feeType === t} onClick={() => setFeeType(t)}>
            {t}
          </Chip>
        ))}
      </div>

      <div className="record-grid gap-2.5">
        {list.map((f) => {
          const st = statusOf(f);

          return (
            <button key={f.id} onClick={() => setOpen(f)} className="text-left">
              <Card className="flex items-center gap-3 p-3">
                <Avatar name={f.studentName} size={40} />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[13px] font-bold text-ink">{f.studentName}</p>

                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusCls[st]}`}
                    >
                      {st}
                    </span>
                  </div>

                  <p className="truncate text-[11px] text-muted-foreground">
                    {f.feeType} · Due {f.dueDate} · Paid {inr(f.paid)} of {inr(f.total)}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-[13px] font-bold text-ink">{inr(balanceOf(f))}</p>

                  <p className="text-[10px] text-muted-foreground">fee balance</p>
                </div>
              </Card>
            </button>
          );
        })}

        {list.length === 0 && (
          <p className="py-6 text-center text-[13px] text-muted-foreground">
            No fee records for this filter.
          </p>
        )}
      </div>

      {open && (
        <Sheet title={`${open.studentName} · ${open.feeType}`} onClose={() => setOpen(null)}>
          <p className="text-[11px] text-muted-foreground">
            {open.className} · Due {open.dueDate}
          </p>

          <div>
            <Line k="Total fee" v={inr(open.total)} />

            <Line k="Discount" v={"− " + inr(open.discount)} />

            <Line k="Paid" v={"− " + inr(open.paid)} />

            <Line k="Pending / Balance" v={inr(balanceOf(open))} strong />

            <Line k="Status" v={statusOf(open)} />

            <Line
              k="Daycare outstanding"
              v={inr(
                care.visits
                  .filter((v) => v.studentId === open.studentId)
                  .reduce((n, v) => n + careBalance(v), 0),
              )}
            />

            <Line
              k="Overall outstanding"
              v={inr(
                fees
                  .filter((f) => f.studentId === open.studentId)
                  .reduce((n, f) => n + balanceOf(f), 0) +
                  care.visits
                    .filter((v) => v.studentId === open.studentId)
                    .reduce((n, v) => n + careBalance(v), 0),
              )}
              strong
            />

            <LinkedDaycareBills studentId={open.studentId} />
          </div>

          {balanceOf(open) > 0 && (
            <PrimaryButton className="w-full" onClick={() => setPaying(open)}>
              Add Payment
            </PrimaryButton>
          )}
        </Sheet>
      )}

      {paying && (
        <PaymentForm
          fees={fees}
          preset={paying === "new" ? undefined : paying}
          onClose={() => setPaying(null)}
          onSave={save}
        />
      )}

      {receipt && <ReceiptPreview {...receipt} onClose={() => setReceipt(null)} />}
    </>
  );
}

/* =====================================================
   PAYMENT FORM
===================================================== */

function PaymentForm({
  fees,
  preset,
  onClose,
  onSave,
}: {
  fees: FeeRecord[];
  preset?: FeeRecord | undefined;
  onClose: () => void;
  onSave: (p: Payment) => Promise<void>;
}) {
  const students = useMemo(
    () => [...new Map(fees.map((f) => [f.studentId, f.studentName])).entries()],
    [fees],
  );

  const [studentId, setStudentId] = useState(preset?.studentId ?? students[0]?.[0] ?? "");

  const [feeType, setFeeType] = useState<FeeType>(preset?.feeType ?? "Term 1");

  const rec = fees.find((f) => f.studentId === studentId && f.feeType === feeType);

  const [amount, setAmount] = useState(preset ? String(balanceOf(preset)) : "");

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const [method, setMethod] = useState<string>("UPI");

  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const amt = Number(amount) || 0;
  const after = rec ? Math.max(0, balanceOf(rec) - amt) : 0;

  return (
    <Sheet title="Add Payment" onClose={onClose}>
      <Label t="Student">
        <select className={field} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
          {students.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </Label>

      <Label t="Fee Type">
        <div className="flex flex-wrap gap-2">
          {feeTypes.map((t) => (
            <Chip key={t} active={feeType === t} onClick={() => setFeeType(t)}>
              {t}
            </Chip>
          ))}
        </div>
      </Label>

      {rec && (
        <p className="rounded-[10px] bg-muted px-3 py-2 text-[11px] text-muted-foreground">
          Total {inr(rec.total)} · Paid {inr(rec.paid)} · Current balance{" "}
          <b className="text-ink">{inr(balanceOf(rec))}</b>
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Label t="Amount (₹)">
          <input
            className={field}
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
          />
        </Label>

        <Label t="Payment date">
          <input
            className={field}
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Label>

        <Label t="Method">
          <select className={field} value={method} onChange={(e) => setMethod(e.target.value)}>
            {paymentMethods.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Label>
      </div>

      <Label t="Notes">
        <input
          className={field}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional"
        />
      </Label>

      <p className="text-[12px] text-muted-foreground">
        Balance after payment: <b className="text-ink">{inr(after)}</b>
      </p>

      {error && (
        <p role="alert" className="text-[12px] text-pending">
          {error}
        </p>
      )}

      <PrimaryButton
        className="w-full"
        disabled={submitting || !rec || amt <= 0 || amt > balanceOf(rec)}
        onClick={() => {
          if (submitting || !rec || amt <= 0 || amt > balanceOf(rec)) return;
          setSubmitting(true);
          setError("");
          void onSave({
            id: `RCPT-${Date.now() % 100000}`,
            feeId: rec.id,
            studentId: rec.studentId,
            studentName: rec.studentName,
            feeType,
            amount: amt,
            date,
            method: method as Payment["method"],
            discount: 0,
            notes,
          })
            .catch((cause: unknown) =>
              setError(cause instanceof Error ? cause.message : "Could not save payment."),
            )
            .finally(() => setSubmitting(false));
        }}
      >
        {submitting ? "Saving…" : "Save Payment"}
      </PrimaryButton>
    </Sheet>
  );
}

/* =====================================================
   RECEIPT
===================================================== */

function ReceiptPreview({ p, f, onClose }: { p: Payment; f: FeeRecord; onClose: () => void }) {
  return (
    <Sheet title="Payment receipt" onClose={onClose}>
      <div className="rounded-[14px] border border-dashed border-border p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="bg-header grid h-9 w-9 place-items-center rounded-[10px] text-primary-foreground">
            <Receipt className="h-4 w-4" />
          </span>

          <div>
            <p className="text-[13px] font-bold text-ink">lexiskidsplayschool</p>

            <p className="text-[10px] text-muted-foreground">
              Receipt {p.id} · {p.date.split("-").reverse().join("/")}
            </p>
          </div>
        </div>

        <Line k="Student" v={`${f.studentName} (${f.className})`} />

        <Line k="Fee Type" v={p.feeType} />

        <Line k="Method" v={p.method} />

        {p.discount > 0 && <Line k="Discount" v={inr(p.discount)} />}

        {p.notes && <Line k="Notes" v={p.notes} />}

        <Line k="Amount received" v={inr(p.amount)} strong />

        <Line k="Balance remaining" v={inr(balanceOf(f))} />
      </div>

      <PrimaryButton className="w-full" onClick={onClose}>
        Done
      </PrimaryButton>
    </Sheet>
  );
}

/* ---------- Daycare billing ---------- */

function DaycareBilling() {
  const { data, update } = useCareData();

  const [draft, setDraft] = useState(data.settings);

  useEffect(() => {
    setDraft(data.settings);
  }, [data.settings]);

  const rates = draft.rates;

  const setRates = (next: typeof daycareRates) =>
    setDraft((d) => ({
      ...d,
      rates: next,
    }));

  const [ratesError, setRatesError] = useState("");

  const [adding, setAdding] = useState(false);

  const rateField = (k: keyof typeof rates, label: string) => (
    <Label t={label}>
      <input
        className={field}
        inputMode="numeric"
        value={rates[k]}
        onChange={(e) =>
          setRates({
            ...rates,
            [k]: Number(e.target.value.replace(/\D/g, "")) || 0,
          })
        }
      />
    </Label>
  );

  return (
    <>
      <Card className="p-3">
        <p className="mb-2 text-[12px] font-bold text-ink">Rates (₹)</p>

        <div className="mb-3 grid grid-cols-2 gap-2">
          <Label t="Billing method">
            <select
              aria-label="Daycare billing method"
              className={field}
              value={draft.method}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  method: e.target.value as "Hourly" | "Daily" | "Monthly",
                }))
              }
            >
              <option>Hourly</option>
              <option>Daily</option>
              <option>Monthly</option>
            </select>
          </Label>

          <Label t="Per day (₹)">
            <input
              aria-label="Daycare daily rate"
              type="number"
              min="0"
              className={field}
              value={draft.daily ?? ""}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  daily: e.target.value === "" ? undefined : Number(e.target.value),
                }))
              }
            />
          </Label>
        </div>

        <div className="mb-3 grid grid-cols-2 gap-2">
          <Label t="Monthly package (₹)">
            <input
              aria-label="Daycare monthly package"
              type="number"
              min="0"
              className={field}
              value={draft.monthly ?? ""}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  monthly: e.target.value === "" ? undefined : Number(e.target.value),
                }))
              }
            />
          </Label>

          <label className="flex items-center gap-2 text-[12px]">
            <input
              type="checkbox"
              checked={draft.chargeAbsent ?? false}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  chargeAbsent: e.target.checked,
                }))
              }
            />
            Charge absent attendance
          </label>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {rateField("hourly", "Per hour")}
          {rateField("saturday", "Saturday")}
          {rateField("holiday", "Holiday")}
          {rateField("snacks", "Snacks")}
        </div>

        {ratesError && (
          <p role="alert" className="mt-2 text-[12px] text-pending">
            {ratesError}
          </p>
        )}

        <PrimaryButton
          className="mt-3"
          onClick={() => {
            try {
              validateDaycareSettings(draft);

              update((d) => ({
                ...d,
                settings: structuredClone(draft),
              }));

              setRatesError("");

              toast.success("Daycare rates saved successfully.");
            } catch (e) {
              setRatesError(e instanceof Error ? e.message : "Unable to save rates.");
            }
          }}
        >
          Done
        </PrimaryButton>
      </Card>

      <div className="flex justify-end">
        <PrimaryButton onClick={() => setAdding(true)}>Add Payment</PrimaryButton>
      </div>

      {adding && <DaycarePaymentForm onClose={() => setAdding(false)} />}

      <LinkedDaycareBills />
    </>
  );
}

/* =====================================================
   EXTRA-CURRICULAR
===================================================== */

function ExtraCurricular() {
  return (
    <Card className="p-4">
      <p className="text-[13px] font-semibold text-ink">
        Activity payment records are not available from the backend yet.
      </p>
      <p className="mt-1 text-[12px] text-muted-foreground">
        No sample payments are shown or saved locally.
      </p>
    </Card>
  );
}
