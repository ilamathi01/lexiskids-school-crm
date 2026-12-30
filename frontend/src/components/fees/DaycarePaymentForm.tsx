import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Field, PrimaryButton, Sheet, inputCls } from "@/components/shell/ui";
import { paymentMethods } from "@/data/fees";
import {
  addDaycarePayment,
  calculateDaycareAmount,
  type DaycarePaymentDetails,
} from "@/lib/daycare-payment";
import { useCareData } from "@/lib/daycare-store";
import { useFeeLedger } from "@/lib/fee-store";
import { apiFetch } from "@/lib/session";
import { reportToday } from "@/lib/report-period";

// Daycare billing method and automatic amount calculation use saved, not draft, rates.
export function DaycarePaymentForm({ onClose }: { onClose: () => void }) {
  const { data, settingsReady, settingsConfigured, settingsError } = useCareData();
  const { students, ready: studentsReady } = useFeeLedger();
  const [studentId, setStudentId] = useState("");
  const today = reportToday();
  const [details, setDetails] = useState<DaycarePaymentDetails>({
    method: data.settings.method,
    date: today,
    month: today.slice(0, 7),
    quantity: 1,
    type: "Weekday",
    snacks: false,
    absent: false,
  });
  const [received, setReceived] = useState("");
  const [method, setMethod] = useState<string>("Cash");
  const [error, setError] = useState("");
  const [requestId] = useState(() => `BILL-${crypto.randomUUID()}`);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const first = students[0];
    if (!studentId && first) setStudentId(first.id);
  }, [studentId, students]);
  useEffect(() => {
    if (settingsReady && settingsConfigured) {
      setDetails((current) => ({ ...current, method: data.settings.method, quantity: 1 }));
    }
  }, [settingsReady, settingsConfigured, data.settings.method]);
  let amount = 0,
    calculationError = "";
  try {
    amount = calculateDaycareAmount(data.settings, details).amount;
  } catch (e) {
    calculationError = e instanceof Error ? e.message : "Unable to calculate amount.";
  }
  const actualReceived = received === "" ? amount : Number(received);
  const set = (patch: Partial<DaycarePaymentDetails>) => {
    setDetails((d) => ({ ...d, ...patch }));
    setError("");
  };
  return (
    <Sheet title="Add Payment" onClose={onClose}>
      {!settingsReady && (
        <p role="status" className="text-[12px] text-muted-foreground">
          Loading server daycare rates…
        </p>
      )}
      {settingsReady && !settingsConfigured && (
        <p role="alert" className="rounded-lg bg-muted p-3 text-[12px] text-ink">
          Daycare rates are not configured on the server. Configure and save the actual rates before
          recording a payment.
        </p>
      )}
      {settingsError && (
        <p role="alert" className="text-[12px] text-destructive">
          {settingsError}
        </p>
      )}
      <Field t="Student">
        <select
          aria-label="Daycare payment student"
          className={inputCls}
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
        >
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} · {s.id}
            </option>
          ))}
        </select>
      </Field>
      <Field t="Billing Method">
        <select
          aria-label="Payment billing method"
          className={inputCls}
          value={details.method}
          onChange={(e) =>
            set({
              method: e.target.value as DaycarePaymentDetails["method"],
              quantity: 1,
              type: "Weekday",
              absent: false,
            })
          }
        >
          {["Hourly", "Daily", "Monthly"].map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </Field>
      {details.method === "Monthly" ? (
        <>
          <Field t="Billing Month">
            <input
              aria-label="Billing month"
              type="month"
              max={today.slice(0, 7)}
              className={inputCls}
              value={details.month}
              onChange={(e) => set({ month: e.target.value })}
            />
          </Field>
          <Field t="Monthly package amount (₹)">
            <input
              aria-label="Monthly package amount"
              className={inputCls}
              readOnly
              value={data.settings.monthly ?? ""}
            />
          </Field>
        </>
      ) : (
        <>
          <Field t="Daycare Date">
            <input
              aria-label="Daycare date"
              type="date"
              max={today}
              className={inputCls}
              value={details.date}
              onChange={(e) => set({ date: e.target.value })}
            />
          </Field>
          <Field t={details.method === "Hourly" ? "Number of Hours" : "Number of Days"}>
            <input
              aria-label={details.method === "Hourly" ? "Number of hours" : "Number of days"}
              type="number"
              min={details.method === "Hourly" ? "0.01" : "1"}
              step={details.method === "Hourly" ? "0.25" : "1"}
              className={inputCls}
              value={details.quantity || ""}
              onChange={(e) => set({ quantity: Number(e.target.value) })}
            />
          </Field>
          {details.method === "Hourly" && (
            <Field t="Care type">
              <select
                aria-label="Payment care type"
                className={inputCls}
                value={details.type}
                onChange={(e) => set({ type: e.target.value as DaycarePaymentDetails["type"] })}
              >
                {["Weekday", "Saturday", "Holiday"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
          )}
          {details.method === "Daily" && (
            <Field t="Attendance status">
              <select
                aria-label="Payment attendance status"
                className={inputCls}
                value={details.absent ? "Absent" : "Present"}
                onChange={(e) => set({ absent: e.target.value === "Absent" })}
              >
                <option>Present</option>
                <option>Absent</option>
              </select>
            </Field>
          )}
        </>
      )}
      <label className="flex h-11 items-center gap-2 text-[12px]">
        <input
          type="checkbox"
          className="accent-primary"
          checked={details.snacks}
          onChange={(e) => set({ snacks: e.target.checked })}
        />
        Snacks
      </label>
      <Field t="Calculated Amount (₹)">
        <input
          aria-label="Calculated amount"
          className={inputCls}
          readOnly
          value={calculationError ? "" : amount}
        />
      </Field>
      {calculationError && (
        <p role="alert" className="text-[12px] text-pending">
          {calculationError}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Field t="Amount Received (₹)">
          <input
            aria-label="Amount received"
            type="number"
            min="0.01"
            max={amount}
            step="0.01"
            className={inputCls}
            value={received === "" ? amount : received}
            onChange={(e) => setReceived(e.target.value)}
          />
        </Field>
        <Field t="Payment Method">
          <select
            aria-label="Payment method"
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
      <p className="text-[12px] text-muted-foreground">
        Remaining balance: ₹{Math.max(0, amount - actualReceived).toLocaleString("en-IN")}
      </p>
      {error && (
        <p role="alert" className="text-[12px] text-pending">
          {error}
        </p>
      )}
      <PrimaryButton
        disabled={
          saved ||
          !settingsReady ||
          !settingsConfigured ||
          Boolean(settingsError) ||
          !studentsReady ||
          !studentId ||
          Boolean(calculationError) ||
          amount <= 0 ||
          !Number.isFinite(actualReceived) ||
          actualReceived <= 0 ||
          actualReceived > amount
        }
        className="w-full disabled:opacity-50"
        onClick={async () => {
          try {
            const student = students.find((s) => s.id === studentId);
            if (!student) throw new Error("Select a valid backend student.");
            const billingDate = details.method === "Monthly" ? `${details.month}-01` : details.date;
            // Validate the local billing rules before recording an irreversible server transaction.
            const preparedBilling = addDaycarePayment(
              data,
              student,
              details,
              actualReceived,
              method,
              requestId,
            );
            const attendance = preparedBilling.visits.find((visit) => visit.id === requestId);
            if (!attendance) throw new Error("Unable to prepare the daycare billing record.");
            const response = await apiFetch("/api/daycare/attendance/payments", {
              method: "POST",
              body: JSON.stringify({
                payment: {
                  serviceType: "DAYCARE",
                  studentId: Number(student.id),
                  amount: actualReceived,
                  paymentDate: `${billingDate}T12:00:00`,
                  paymentMethod: method,
                  receiptNumber: requestId,
                  description: `Daycare ${details.method} billing · ${billingDate}`,
                },
                attendance,
              }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok)
              throw new Error(result.message || `Payment save failed (${response.status}).`);
            setSaved(true);
            window.dispatchEvent(new Event("lexis-fees-updated"));
            toast.success("Daycare payment saved to the server.");
            onClose();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Unable to save payment.");
          }
        }}
      >
        Save Payment
      </PrimaryButton>
    </Sheet>
  );
}
