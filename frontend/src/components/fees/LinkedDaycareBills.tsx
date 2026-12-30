import { useState } from "react";
import { Card, Field, PrimaryButton, Sheet, inputCls } from "@/components/shell/ui";
import { inr, paymentMethods } from "@/data/fees";
import {
  billCare,
  careBalance,
  careCredit,
  carePaid,
  carePayments,
  careTotals,
  hasCareCharge,
  payCare,
  useCareData,
  type CarePayment,
  type CareVisit,
} from "@/lib/daycare-store";
import { hasLocalDemoSession } from "@/lib/local-demo";
import { apiFetch } from "@/lib/session";
import { reportToday } from "@/lib/report-period";

export function LinkedDaycareBills({ studentId }: { studentId?: string } = {}) {
  const { data, update, visitsReady, visitsError } = useCareData();
  const [month, setMonth] = useState(reportToday().slice(0, 7));
  const [method, setMethod] = useState<string>("Cash");
  const [receipt, setReceipt] = useState<{ visit: CareVisit; payment: CarePayment } | null>(null);
  const [paying, setPaying] = useState<CareVisit | null>(null);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [requestId, setRequestId] = useState("");
  // Manual daycare bills share existing balance, partial-payment and receipt controls.
  const rows = data.visits.filter(
    (v) => (!studentId || v.studentId === studentId) && (studentId || v.date.startsWith(month)),
  );
  const totals = careTotals(rows);
  const students = [...new Set(rows.map((v) => v.studentId))];
  return (
    <section className="space-y-3" aria-label="Saved daycare bills">
      {!visitsReady && (
        <p role="status" className="text-[12px] text-muted-foreground">
          Loading daycare bills from server…
        </p>
      )}
      {visitsError && (
        <p role="alert" className="text-[12px] text-destructive">
          {visitsError}
        </p>
      )}
      <h2 className="text-[13px] font-bold text-ink">Attendance-linked daycare bills</h2>
      <div className="flex flex-wrap gap-3">
        {!studentId && (
          <Field t="Billing period">
            <input
              aria-label="Daycare billing month"
              type="month"
              className={inputCls}
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </Field>
        )}
        <Field t="Payment method">
          <select
            aria-label="Daycare payment method"
            className={inputCls}
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          >
            {paymentMethods.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[
          ["Charges", totals.charges],
          ["Collected", totals.collected],
          ["Pending", totals.pending],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-daycare-soft p-2 text-center text-daycare">
            <p className="text-[13px] font-bold">{inr(Number(value))}</p>
            <p className="text-[10px]">{label}</p>
          </div>
        ))}
      </div>
      {totals.credit > 0 && (
        <p className="text-[12px] text-income">Unapplied daycare credit: {inr(totals.credit)}</p>
      )}
      {error && (
        <p role="alert" className="text-[12px] text-pending">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {students.map((id) => (
          <PrimaryButton
            key={id}
            variant="ghost"
            className="border border-border text-daycare disabled:opacity-50"
            disabled={
              !visitsReady ||
              Boolean(visitsError) ||
              !rows.some((r) => r.studentId === id && hasCareCharge(r) && !r.billedAt)
            }
            onClick={async () => {
              const saved = await update((d) =>
                rows
                  .filter((r) => r.studentId === id && hasCareCharge(r))
                  .reduce((next, r) => billCare(next, r.id), d),
              );
              setError(
                saved ? "" : "Unable to generate bill. Check server connectivity and retry.",
              );
            }}
          >
            Generate Monthly Bill · {rows.find((r) => r.studentId === id)?.studentName} · {id}
          </PrimaryButton>
        ))}
      </div>
      <Card className="overflow-x-auto">
        <table
          aria-label="Linked daycare billing records"
          className="w-full min-w-[1000px] text-left text-[12px]"
        >
          <thead className="bg-muted text-muted-foreground">
            <tr>
              {[
                "Student / ID",
                "Date / Period",
                "Service",
                "Hours",
                "Rate",
                "Amount",
                "Paid / Balance",
                "Status",
                "Action",
              ].map((h) => (
                <th key={h} className="px-3 py-2">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((v) => (
              <tr key={v.id} className="border-t border-border">
                <td className="px-3 py-2 font-semibold">
                  {v.studentName} · {v.studentId}
                  <p className="text-[10px] text-muted-foreground">{v.feeId ?? `FEE-${v.id}`}</p>
                </td>
                <td className="px-3 py-2">
                  {v.date}
                  <p>
                    {v.date.slice(0, 7)}
                    {v.billingDetails && (
                      <span>
                        {" "}
                        ·{" "}
                        {v.billingDetails.method === "Monthly"
                          ? "Package"
                          : `${v.billingDetails.quantity} ${v.method === "Daily" ? "days" : "hours"}`}
                      </span>
                    )}
                  </p>
                </td>
                <td className="px-3 py-2">
                  Daycare · {v.method ?? "Hourly"} · {v.type}
                  {v.status === "Absent" ? " · Absent" : ""}
                  {v.snacks ? " · Snacks" : ""}
                </td>
                <td className="px-3 py-2">{v.hours?.toFixed(2) ?? "—"}</td>
                <td className="px-3 py-2">
                  {v.rate !== undefined
                    ? `${inr(v.rate)} / ${v.method === "Monthly" ? "month" : v.method === "Daily" ? "day" : "hour"}`
                    : "—"}
                </td>
                <td className="px-3 py-2">
                  {v.amount !== undefined ? inr(v.amount) : "—"}
                  {(v.adjustments?.length ?? 0) > 0 && (
                    <p className="text-[10px] text-muted-foreground">
                      Adjustment {inr((v.amount ?? 0) - (v.billedAmount ?? 0))}
                    </p>
                  )}
                </td>
                <td className="px-3 py-2">
                  {inr(carePaid(v))} / {inr(careBalance(v))}
                  {careCredit(v) > 0 && <p className="text-income">Credit {inr(careCredit(v))}</p>}
                </td>
                <td className="px-3 py-2">
                  {hasCareCharge(v)
                    ? v.billingStatus === "Billed"
                      ? "Pending"
                      : v.billingStatus
                    : "In Progress"}
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1">
                    {hasCareCharge(v) && careBalance(v) > 0 && (
                      <PrimaryButton
                        onClick={() => {
                          setPaying(v);
                          setAmount(String(careBalance(v)));
                          setRequestId(`RCPT-${crypto.randomUUID()}`);
                        }}
                      >
                        Record Payment
                      </PrimaryButton>
                    )}
                    {carePayments(v).map((p, i) => (
                      <PrimaryButton
                        key={p.id}
                        variant="ghost"
                        onClick={() => setReceipt({ visit: v, payment: p })}
                      >
                        Receipt {i + 1}
                      </PrimaryButton>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && (
          <p className="p-4 text-[12px] text-muted-foreground">
            No saved daycare visits for this billing period.
          </p>
        )}
      </Card>
      {paying && (
        <Sheet
          title={`Record daycare payment · ${paying.studentName}`}
          onClose={() => setPaying(null)}
        >
          <p className="text-[12px]">Outstanding: {inr(careBalance(paying))}</p>
          <Field t="Amount received (₹)">
            <input
              aria-label="Daycare payment amount"
              type="number"
              min="0.01"
              step="0.01"
              className={inputCls}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          {error && (
            <p role="alert" className="text-[12px] text-pending">
              {error}
            </p>
          )}
          <PrimaryButton
            className="w-full"
            onClick={async () => {
              const paidAmount = Number(amount);
              if (!Number.isFinite(paidAmount) || paidAmount <= 0) {
                setError("Enter a valid payment amount greater than zero.");
                return;
              }
              if (!hasLocalDemoSession()) {
                const now = new Date();
                const localNow = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
                  .toISOString()
                  .slice(0, 19);
                const spResponse = await apiFetch("/api/service-payments", {
                  method: "POST",
                  body: JSON.stringify({
                    serviceType: "DAYCARE",
                    studentId: Number(paying.studentId),
                    amount: paidAmount,
                    paymentDate: localNow,
                    paymentMethod: method,
                    receiptNumber: requestId,
                    description: `Daycare attendance · ${paying.date}`,
                    schoolSharePercent: 100,
                    providerSharePercent: 0,
                  }),
                });
                if (!spResponse.ok) {
                  const errBody = await spResponse.json().catch(() => ({}));
                  setError(
                    errBody.message ||
                      errBody.error ||
                      `Unable to record service payment (${spResponse.status}).`,
                  );
                  return;
                }
              }
              let receiptData: { visit: CareVisit; payment: CarePayment } | null = null;
              const saved = await update((d) => {
                const next = payCare(d, paying.id, method, new Date(), paidAmount, requestId);
                const visit = next.visits.find((r) => r.id === paying.id);
                const payment = visit && carePayments(visit).find((p) => p.id === requestId);
                if (visit && payment) receiptData = { visit, payment };
                return next;
              });
              if (!saved) {
                setError("Payment was not saved. Check server connectivity and retry.");
                return;
              }
              window.dispatchEvent(new Event("lexis-fees-updated"));
              if (receiptData) setReceipt(receiptData);
              setPaying(null);
              setError("");
            }}
          >
            Save Payment
          </PrimaryButton>
        </Sheet>
      )}
      {receipt && (
        <Sheet title="Daycare payment receipt" onClose={() => setReceipt(null)}>
          <p className="text-[13px] font-bold text-ink">lexiskidsplayschool</p>
          <p className="break-all text-[11px] text-muted-foreground">
            Receipt {receipt.payment.id}
          </p>
          <p className="text-[13px]">
            {receipt.visit.studentName} · {receipt.visit.studentId}
          </p>
          <p className="text-[12px]">Daycare · Care date: {receipt.visit.date}</p>
          <p className="text-[12px]">
            Paid: {reportToday(new Date(receipt.payment.paidAt))} · {receipt.payment.method}
          </p>
          <p className="text-lg font-bold text-income">
            Amount received: {inr(receipt.payment.amount)}
          </p>
          <p className="text-[12px]">
            Visit daycare outstanding: {inr(careBalance(receipt.visit))}
          </p>
          <p className="text-[12px]">
            Student daycare outstanding:{" "}
            {inr(
              careTotals(data.visits.filter((v) => v.studentId === receipt.visit.studentId))
                .pending,
            )}
          </p>
          <PrimaryButton onClick={() => window.print()}>Print receipt</PrimaryButton>
          <PrimaryButton onClick={() => setReceipt(null)}>Done</PrimaryButton>
        </Sheet>
      )}
    </section>
  );
}
