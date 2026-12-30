import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useFeeLedger,
  buildFees,
  appendPayment,
  demoLedgerOwner,
  schoolShare,
  type FeeStudent,
  activityMonths,
  type SavedActivity,
} from "@/lib/fee-store";
import { hasLocalDemoSession } from "@/lib/local-demo";
import { reportToday } from "@/lib/report-period";
import { apiFetch, hasSessionRole } from "@/lib/session";
import { toast } from "sonner";
import { X, Receipt, Pencil, Trash2 } from "lucide-react";
import { Avatar, Card, Chip, PageHeader, PrimaryButton } from "@/components/shell/ui";
import { useCareData } from "@/lib/daycare-store";
import { LinkedDaycareBills } from "./LinkedDaycareBills";
import { DaycarePaymentForm } from "./DaycarePaymentForm";
import { validateDaycareSettings } from "@/lib/daycare-payment";

import {
  activities,
  balanceOf,
  daycareRates,
  feeTypes,
  inr,
  months,
  paymentMethods,
  type FeeRecord,
  type FeeType,
  type Payment,
} from "@/data/fees";

const field =
  "h-11 min-w-0 max-w-full w-full rounded-[12px] border border-border bg-card px-3 text-[13px] outline-none focus:border-primary";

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
  demo: demoProp,
}: {
  initialTab?: string | undefined;
  demo?: boolean;
} = {}) {
  const isDemo = Boolean(demoProp) || hasLocalDemoSession();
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
          <SchoolFees demo={isDemo} />
        ) : tab === "Daycare" ? (
          <DaycareBilling />
        ) : (
          <ExtraCurricular demo={isDemo} />
        )}
      </div>
    </>
  );
}

/* =====================================================
   SCHOOL FEES
===================================================== */

type BackendFee = {
  id: number;
  studentId: number;
  feeType: string;
  termOrMonth?: string | null;
  totalAmount: number;
  paidAmount: number;
  discount: number;
  dueDate?: string | null;
  status?: string | null;
  activity?: string | null;
  notes?: string | null;
};
type BackendFeeStudent = {
  id: number;
  studentName: string;
  className?: string | null;
  status?: string | null;
};

function SchoolFees({ demo = false }: { demo?: boolean }) {
  const queryClient = useQueryClient();
  const isAdmin = hasSessionRole("ADMIN");
  const { students: demoStudents, ledger } = useFeeLedger();
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [paying, setPaying] = useState<BackendFee | null>(null);
  const [editingFee, setEditingFee] = useState<BackendFee | null>(null);
  const [editValues, setEditValues] = useState({ totalAmount: "", discount: "", dueDate: "" });
  const [newFee, setNewFee] = useState({
    studentId: "",
    feeType: "Term 1",
    totalAmount: "",
    dueDate: "",
  });
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "Cash" | "UPI" | "Bank Transfer" | "Cheque" | "Card"
  >("UPI");
  const [paymentDate, setPaymentDate] = useState(reportToday());
  const [receiptNumber, setReceiptNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const feesQuery = useQuery({
    queryKey: ["school-fees-live"],
    enabled: !demo,
    queryFn: async ({ signal }) => {
      const response = await apiFetch("/api/fees", { signal });
      const body = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(body))
        throw new Error(`Unable to load school fees (${response.status}).`);
      return body as BackendFee[];
    },
    refetchOnWindowFocus: true,
  });
  const studentsQuery = useQuery({
    queryKey: ["school-fee-students-live"],
    enabled: !demo,
    queryFn: async ({ signal }) => {
      const response = await apiFetch("/api/students", { signal });
      const body = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(body))
        throw new Error(`Unable to load students (${response.status}).`);
      return body as BackendFeeStudent[];
    },
  });
  type FeeReceipt = {
    id: number;
    feeId: number;
    studentId: number;
    amount: number;
    paymentDate: string;
    paymentMethod: string;
    receiptNumber: string;
    notes?: string | null;
  };
  const receiptsQuery = useQuery({
    queryKey: ["school-fee-receipts", paying?.id],
    enabled: !demo && Boolean(paying?.id && paying.id > 0),
    queryFn: async ({ signal }) => {
      const response = await apiFetch(`/api/fees/${paying!.id}/payments`, { signal });
      const body = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(body)) {
        throw new Error(`Unable to load fee receipts (${response.status}).`);
      }
      return body as FeeReceipt[];
    },
  });
  const students = useMemo(
    () =>
      demo
        ? demoStudents.map((s, idx) => ({
            id: Number(s.id) || idx + 1,
            studentName: s.name,
            className: s.className,
            status: "Active",
          }))
        : (studentsQuery.data ?? []),
    [demo, demoStudents, studentsQuery.data],
  );
  const demoStudentIdByNum = useMemo(() => {
    const map = new Map<number, string>();
    demoStudents.forEach((s, idx) => map.set(Number(s.id) || idx + 1, s.id));
    return map;
  }, [demoStudents]);
  const liveOrDemoFees: BackendFee[] = useMemo(() => {
    if (!demo) return feesQuery.data ?? [];
    return buildFees(demoStudents, ledger.school).map((f, idx) => {
      const numStudentId =
        Number(f.studentId) || demoStudents.findIndex((s) => s.id === f.studentId) + 1;
      return {
        id: -(idx + 1),
        studentId: numStudentId,
        feeType: f.feeType,
        termOrMonth: f.feeType,
        totalAmount: f.total,
        paidAmount: f.paid,
        discount: f.discount,
        dueDate: f.dueDate,
        notes: f.id,
      };
    });
  }, [demo, demoStudents, ledger.school, feesQuery.data]);
  const names = new Map(students.map((student) => [student.id, student.studentName]));
  const rows = liveOrDemoFees.filter((fee) =>
    (names.get(fee.studentId) ?? "").toLowerCase().includes(search.toLowerCase()),
  );
  const collected = rows.reduce((sum, fee) => sum + Number(fee.paidAmount || 0), 0);
  const discountTotal = rows.reduce((sum, fee) => sum + Number(fee.discount || 0), 0);
  const balance = rows.reduce(
    (sum, fee) =>
      sum +
      Math.max(
        0,
        Number(fee.totalAmount || 0) - Number(fee.discount || 0) - Number(fee.paidAmount || 0),
      ),
    0,
  );

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["school-fees-live"] });
  const saveNewFee = async () => {
    const amount = Number(newFee.totalAmount);
    if (!newFee.studentId || !newFee.feeType.trim() || !Number.isFinite(amount) || amount <= 0) {
      setFormError("Select a student and enter a valid fee amount.");
      return;
    }
    setBusy(true);
    setFormError("");
    try {
      const response = await apiFetch("/api/fees", {
        method: "POST",
        body: JSON.stringify({
          studentId: Number(newFee.studentId),
          feeType: newFee.feeType,
          termOrMonth: newFee.feeType,
          totalAmount: amount,
          paidAmount: 0,
          discount: 0,
          dueDate: newFee.dueDate || null,
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(body.message || `Fee creation failed (${response.status}).`);
      setAdding(false);
      setNewFee({ studentId: "", feeType: "Term 1", totalAmount: "", dueDate: "" });
      await refresh();
      toast.success("Fee record saved to the school database.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to save fee.");
    } finally {
      setBusy(false);
    }
  };
  const savePayment = async () => {
    if (!paying) return;
    const amount = Number(paymentAmount);
    const due = Math.max(
      0,
      Number(paying.totalAmount) - Number(paying.discount || 0) - Number(paying.paidAmount || 0),
    );
    if (!Number.isFinite(amount) || amount <= 0 || amount > due) {
      setFormError("Enter a payment amount within the outstanding balance.");
      return;
    }
    setBusy(true);
    setFormError("");
    try {
      if (demo) {
        const sid = demoStudentIdByNum.get(paying.studentId) ?? String(paying.studentId);
        appendPayment(
          demoLedgerOwner,
          {
            id: receiptNumber || `PAY-${crypto.randomUUID()}`,
            feeId: paying.notes || `${sid}-${paying.feeType}`,
            studentId: sid,
            studentName: names.get(paying.studentId) ?? `Student ${paying.studentId}`,
            feeType: paying.feeType as FeeType,
            amount,
            date: paymentDate,
            method: paymentMethod,
            discount: 0,
            notes: "",
          },
          "school",
        );
        setPaying(null);
        setPaymentAmount("");
        setReceiptNumber("");
        toast.success(`Demo payment saved (${receiptNumber}).`);
        return;
      }
      const now = new Date();
      const paymentDateTime =
        paymentDate === reportToday()
          ? new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 19)
          : `${paymentDate}T00:00:00`;
      const response = await apiFetch(`/api/fees/${paying.id}/payments`, {
        method: "POST",
        body: JSON.stringify({
          amount,
          paymentMethod,
          paymentDate: paymentDateTime,
          receiptNumber,
          notes: null,
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(body.message || body.error || `Payment save failed (${response.status}).`);
      setPaying(null);
      setPaymentAmount("");
      setReceiptNumber("");
      await refresh();
      await queryClient.invalidateQueries({ queryKey: ["school-fee-receipts", paying.id] });
      window.dispatchEvent(new Event("lexis-fees-updated"));
      toast.success(`Payment saved. Receipt: ${body.receiptNumber ?? receiptNumber}`);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to save payment.");
    } finally {
      setBusy(false);
    }
  };

  const saveFeeEdit = async () => {
    if (!editingFee || demo) return;
    const totalAmount = Number(editValues.totalAmount);
    const discount = Number(editValues.discount || 0);
    if (
      !Number.isFinite(totalAmount) ||
      totalAmount <= 0 ||
      !Number.isFinite(discount) ||
      discount < 0
    ) {
      setFormError("Enter a valid total amount and non-negative discount.");
      return;
    }
    setBusy(true);
    setFormError("");
    try {
      const response = await apiFetch(`/api/fees/${editingFee.id}`, {
        method: "PUT",
        body: JSON.stringify({
          studentId: editingFee.studentId,
          feeType: editingFee.feeType,
          termOrMonth: editingFee.termOrMonth ?? editingFee.feeType,
          totalAmount,
          paidAmount: editingFee.paidAmount,
          discount,
          dueDate: editValues.dueDate || null,
          notes: editingFee.notes ?? null,
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(body.message || body.error || `Fee update failed (${response.status}).`);
      setEditingFee(null);
      await refresh();
      toast.success("Fee record updated.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to update fee.");
    } finally {
      setBusy(false);
    }
  };

  const removeFee = async (fee: BackendFee) => {
    if (demo || !isAdmin || busy) return;
    if (!window.confirm(`Delete ${fee.feeType} fee record?`)) return;
    setBusy(true);
    try {
      const response = await apiFetch(`/api/fees/${fee.id}`, { method: "DELETE" });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.message || body.error || `Fee delete failed (${response.status}).`);
      }
      await refresh();
      toast.success("Fee record deleted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete fee.");
    } finally {
      setBusy(false);
    }
  };

  if (!demo && (feesQuery.isPending || studentsQuery.isPending))
    return (
      <p role="status" className="py-8 text-center text-sm text-muted-foreground">
        Loading live fee records…
      </p>
    );
  if (!demo && (feesQuery.isError || studentsQuery.isError))
    return (
      <p role="alert" className="py-6 text-center text-sm text-destructive">
        {feesQuery.error?.message ||
          studentsQuery.error?.message ||
          "Unable to load live fee records."}
      </p>
    );

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Collected" value={inr(collected)} cls="bg-income-soft text-income" />
        <Stat label="Discount" value={inr(discountTotal)} cls="bg-primary-soft text-primary" />
        <Stat label="Balance" value={inr(balance)} cls="bg-pending-soft text-pending" />
      </div>
      <div className="action-row gap-2">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search student"
          className={field}
        />
        {!demo && (
          <PrimaryButton
            onClick={() => {
              setFormError("");
              setAdding(true);
            }}
            className="shrink-0"
          >
            Create Fee
          </PrimaryButton>
        )}
      </div>
      <div className="record-grid gap-2.5">
        {rows.map((fee) => {
          const total = Number(fee.totalAmount || 0);
          const paid = Number(fee.paidAmount || 0);
          const discount = Number(fee.discount || 0);
          const due = Math.max(0, total - paid - discount);
          const status = due <= 0 ? "Paid" : paid > 0 ? "Partial" : "Pending";
          return (
            <Card key={fee.id} className="flex items-center gap-3 p-3">
              <Avatar name={names.get(fee.studentId) ?? `Student ${fee.studentId}`} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-bold text-ink">
                  {names.get(fee.studentId) ?? `Student #${fee.studentId}`}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {fee.feeType} · Paid {inr(paid)} / {inr(total)} · Due {fee.dueDate || "—"}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Balance {inr(due)} · {status}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {!demo && (
                  <button
                    type="button"
                    aria-label="Edit fee"
                    onClick={() => {
                      setEditingFee(fee);
                      setEditValues({
                        totalAmount: String(fee.totalAmount),
                        discount: String(fee.discount || 0),
                        dueDate: fee.dueDate || "",
                      });
                      setFormError("");
                    }}
                    className="grid h-10 w-10 place-items-center rounded-[10px] border border-border text-ink"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
                {!demo && isAdmin && Number(fee.paidAmount || 0) === 0 && (
                  <button
                    type="button"
                    aria-label="Delete fee"
                    onClick={() => void removeFee(fee)}
                    className="grid h-10 w-10 place-items-center rounded-[10px] bg-expense-soft text-expense"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <PrimaryButton
                  disabled={due <= 0}
                  onClick={() => {
                    setPaying(fee);
                    setPaymentAmount(String(due));
                    setPaymentDate(reportToday());
                    setReceiptNumber(`FEE-${crypto.randomUUID()}`);
                    setFormError("");
                  }}
                >
                  Record payment
                </PrimaryButton>
              </div>
            </Card>
          );
        })}
        {rows.length === 0 && (
          <p className="py-6 text-center text-[13px] text-muted-foreground">
            No database fee records found. Create a fee record to begin.
          </p>
        )}
      </div>
      {adding && (
        <Sheet title="Create school fee" onClose={() => setAdding(false)}>
          <Label t="Student">
            <select
              className={field}
              value={newFee.studentId}
              onChange={(event) => setNewFee({ ...newFee, studentId: event.target.value })}
            >
              <option value="">Select student</option>
              {students
                .filter((student) => student.status === "Active")
                .map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.studentName} · {student.className}
                  </option>
                ))}
            </select>
          </Label>
          <Label t="Fee type">
            <select
              className={field}
              value={newFee.feeType}
              onChange={(event) => setNewFee({ ...newFee, feeType: event.target.value })}
            >
              {["Application", "Term 1", "Term 2", "Term 3", "Annual", "Other"].map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </Label>
          <Label t="Total amount (₹)">
            <input
              className={field}
              inputMode="decimal"
              value={newFee.totalAmount}
              onChange={(event) => setNewFee({ ...newFee, totalAmount: event.target.value })}
            />
          </Label>
          <Label t="Due date">
            <input
              className={field}
              type="date"
              value={newFee.dueDate}
              onChange={(event) => setNewFee({ ...newFee, dueDate: event.target.value })}
            />
          </Label>
          {formError && (
            <p role="alert" className="text-xs text-destructive">
              {formError}
            </p>
          )}
          <PrimaryButton className="w-full" disabled={busy} onClick={() => void saveNewFee()}>
            {busy ? "Saving…" : "Save fee"}
          </PrimaryButton>
        </Sheet>
      )}
      {editingFee && (
        <Sheet title={`Edit ${editingFee.feeType}`} onClose={() => setEditingFee(null)}>
          <Label t="Total amount (₹)">
            <input
              className={field}
              inputMode="decimal"
              value={editValues.totalAmount}
              onChange={(event) =>
                setEditValues({ ...editValues, totalAmount: event.target.value })
              }
            />
          </Label>
          <Label t="Discount (₹)">
            <input
              className={field}
              inputMode="decimal"
              value={editValues.discount}
              onChange={(event) => setEditValues({ ...editValues, discount: event.target.value })}
            />
          </Label>
          <Label t="Due date">
            <input
              className={field}
              type="date"
              value={editValues.dueDate}
              onChange={(event) => setEditValues({ ...editValues, dueDate: event.target.value })}
            />
          </Label>
          {formError && (
            <p role="alert" className="text-xs text-destructive">
              {formError}
            </p>
          )}
          <PrimaryButton className="w-full" disabled={busy} onClick={() => void saveFeeEdit()}>
            {busy ? "Saving…" : "Update fee"}
          </PrimaryButton>
        </Sheet>
      )}
      {paying && (
        <Sheet title="Record school fee payment" onClose={() => setPaying(null)}>
          <p className="text-sm text-muted-foreground">
            {names.get(paying.studentId) ?? `Student #${paying.studentId}`} · {paying.feeType}
          </p>
          <p className="text-sm">
            Outstanding:{" "}
            <b>
              {inr(
                Math.max(
                  0,
                  Number(paying.totalAmount) -
                    Number(paying.discount || 0) -
                    Number(paying.paidAmount || 0),
                ),
              )}
            </b>
          </p>
          <Label t="Amount received (₹)">
            <input
              className={field}
              inputMode="decimal"
              value={paymentAmount}
              onChange={(event) => setPaymentAmount(event.target.value)}
            />
          </Label>
          <Label t="Payment method">
            <select
              className={field}
              value={paymentMethod}
              onChange={(event) => setPaymentMethod(event.target.value as typeof paymentMethod)}
            >
              {["Cash", "UPI", "Bank Transfer", "Cheque", "Card"].map((method) => (
                <option key={method}>{method}</option>
              ))}
            </select>
          </Label>
          <Label t="Payment date">
            <input
              className={field}
              type="date"
              max={reportToday()}
              value={paymentDate}
              onChange={(event) => setPaymentDate(event.target.value)}
            />
          </Label>
          <p className="text-xs text-muted-foreground">
            Receipt: {receiptNumber || "Generating…"}. Payment and fee balance are saved together on
            the server.
          </p>
          <div className="rounded-lg border border-border p-3">
            <p className="mb-2 text-xs font-bold text-ink">Payment history</p>
            {receiptsQuery.isPending ? (
              <p className="text-xs text-muted-foreground">Loading receipts…</p>
            ) : receiptsQuery.isError ? (
              <p role="alert" className="text-xs text-destructive">
                {receiptsQuery.error instanceof Error
                  ? receiptsQuery.error.message
                  : "Unable to load receipts."}
              </p>
            ) : (receiptsQuery.data ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">No payments recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {(receiptsQuery.data ?? []).map((receipt) => (
                  <div key={receipt.id} className="flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{receipt.receiptNumber}</p>
                      <p className="text-muted-foreground">
                        {receipt.paymentMethod} · {String(receipt.paymentDate).slice(0, 10)}
                      </p>
                    </div>
                    <p className="shrink-0 font-bold text-ink">{inr(Number(receipt.amount))}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          {formError && (
            <p role="alert" className="text-xs text-destructive">
              {formError}
            </p>
          )}
          <PrimaryButton
            className="w-full"
            disabled={busy || !receiptNumber || !paymentDate || !paymentAmount}
            onClick={() => void savePayment()}
          >
            {busy ? "Saving…" : "Save payment"}
          </PrimaryButton>
        </Sheet>
      )}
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
  onSave: (p: Payment) => void;
}) {
  const students = useMemo(
    () => [...new Map(fees.map((f) => [f.studentId, f.studentName])).entries()],
    [fees],
  );

  const [studentId, setStudentId] = useState(preset?.studentId ?? students[0]?.[0] ?? "");

  const [feeType, setFeeType] = useState<FeeType>(preset?.feeType ?? "Term 1");

  const rec = fees.find((f) => f.studentId === studentId && f.feeType === feeType);

  const [amount, setAmount] = useState(preset ? String(balanceOf(preset)) : "");

  const [date, setDate] = useState(reportToday());

  const [method, setMethod] = useState<string>("UPI");

  const [discount, setDiscount] = useState("0");

  const [notes, setNotes] = useState("");

  const amt = Number(amount) || 0;
  const disc = Number(discount) || 0;

  const after = rec ? Math.max(0, rec.total - rec.discount - disc - rec.paid - amt) : 0;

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

        <Label t="Discount (₹)">
          <input
            className={field}
            inputMode="numeric"
            value={discount}
            onChange={(e) => setDiscount(e.target.value.replace(/\D/g, ""))}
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

      <PrimaryButton
        className="w-full"
        onClick={() =>
          rec &&
          amt + disc > 0 &&
          onSave({
            id: `RCPT-${crypto.randomUUID()}`,
            feeId: rec.id,
            studentId: rec.studentId,
            studentName: rec.studentName,
            feeType,
            amount: amt,
            date,
            method: method as Payment["method"],
            discount: disc,
            notes,
          })
        }
      >
        Save Payment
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
  const { data, settingsReady, settingsConfigured, settingsError, saveSettings } = useCareData();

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
        type="number"
        min="0"
        step="0.01"
        value={rates[k]}
        onChange={(e) =>
          setRates({
            ...rates,
            [k]: e.target.value === "" ? 0 : Number(e.target.value),
          })
        }
      />
    </Label>
  );

  return (
    <>
      <Card className="p-3">
        <p className="mb-2 text-[12px] font-bold text-ink">Rates (₹)</p>
        {!settingsReady && (
          <p role="status" className="mb-2 text-[12px] text-muted-foreground">
            Loading saved daycare rates from server…
          </p>
        )}
        {settingsReady && !settingsConfigured && !settingsError && (
          <p role="status" className="mb-2 rounded-lg bg-muted p-2 text-[12px] text-ink">
            Daycare rates are not configured yet. Enter the actual school rates and save them to the
            server before accepting payments.
          </p>
        )}
        {settingsError && (
          <p role="alert" className="mb-2 text-[12px] text-destructive">
            {settingsError} Rates cannot be treated as configured until the server responds.
          </p>
        )}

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
          disabled={!settingsReady || Boolean(settingsError)}
          onClick={async () => {
            try {
              validateDaycareSettings(draft);
              await saveSettings(structuredClone(draft));
              setRatesError("");
              toast.success("Daycare rates saved to the server.");
            } catch (e) {
              setRatesError(e instanceof Error ? e.message : "Unable to save rates.");
            }
          }}
        >
          Save Rates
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

function ExtraCurricular({ demo = false }: { demo?: boolean }) {
  const { owner, students, ledger } = useFeeLedger();
  const queryClient = useQueryClient();
  const months = activityMonths();
  const [share, setShare] = useState(60);
  const [month, setMonth] = useState(months[12] ?? "");
  const [act, setAct] = useState<string>("All");
  const [adding, setAdding] = useState(false);

  const monthDate = new Date(`${month} 1`);
  const monthStart = Number.isNaN(monthDate.getTime())
    ? ""
    : `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, "0")}-01`;
  const monthEnd = Number.isNaN(monthDate.getTime())
    ? ""
    : `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, "0")}-${String(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate()).padStart(2, "0")}`;
  type LiveActivityPayment = {
    id: number | string;
    studentId: number | string;
    amount: number;
    paymentDate: string;
    paymentMethod: string;
    receiptNumber?: string;
    description?: string;
    schoolShareAmount: number;
    providerShareAmount: number;
  };
  type LiveActivityReport = {
    totalCollection: number;
    schoolShareTotal: number;
    providerShareTotal: number;
    payments: LiveActivityPayment[];
  };
  const reportQuery = useQuery({
    queryKey: ["reports", "service-payments", "EXTRA_CURRICULAR", monthStart, monthEnd],
    enabled: !demo && Boolean(owner && monthStart && monthEnd),
    staleTime: 30_000,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await apiFetch(
        `/api/reports/service-payments?serviceType=EXTRA_CURRICULAR&startDate=${monthStart}&endDate=${monthEnd}`,
        { signal },
      );
      if (!response.ok) throw new Error(`Unable to load activity payments (${response.status}).`);
      return (await response.json()) as LiveActivityReport;
    },
  });
  const demoList: LiveActivityPayment[] = useMemo(
    () =>
      demo
        ? ledger.activities
            .filter((p) => p.month === month && (act === "All" || p.activity === act))
            .map((p) => {
              const sShare = schoolShare(p);
              return {
                id: p.id,
                studentId: p.studentName,
                amount: p.amount,
                paymentDate: p.paidDate,
                paymentMethod: "Cash",
                description: `${p.activity} · ${p.month}`,
                schoolShareAmount: sShare,
                providerShareAmount: p.amount - sShare,
              };
            })
        : [],
    [demo, ledger.activities, month, act],
  );
  const list = demo
    ? demoList
    : (reportQuery.data?.payments ?? []).filter(
        (payment) => act === "All" || (payment.description ?? "").startsWith(act),
      );
  const total =
    !demo && act === "All"
      ? Number(reportQuery.data?.totalCollection ?? 0)
      : list.reduce((sum, payment) => sum + payment.amount, 0);
  const providerTotal =
    !demo && act === "All"
      ? Number(reportQuery.data?.providerShareTotal ?? 0)
      : list.reduce((sum, payment) => sum + payment.providerShareAmount, 0);
  const schoolTotal =
    !demo && act === "All"
      ? Number(reportQuery.data?.schoolShareTotal ?? 0)
      : list.reduce((sum, payment) => sum + payment.schoolShareAmount, 0);

  return (
    <>
      <Card className="p-3">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-bold text-ink">Revenue sharing</p>
          <p className="text-[11px] text-muted-foreground">
            The selected provider/school split is saved with each payment transaction.
          </p>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={share}
          onChange={(e) => setShare(Number(e.target.value))}
          aria-label="Provider share percentage"
          className="mt-2 h-8 w-full accent-primary"
        />
        <div className="mt-2 grid grid-cols-3 gap-2">
          <Stat label="Collected" value={inr(total)} cls="bg-primary-soft text-primary" />
          <Stat label="Provider" value={inr(providerTotal)} cls="bg-activity-soft text-activity" />
          <Stat label="School" value={inr(schoolTotal)} cls="bg-income-soft text-income" />
        </div>
      </Card>
      <div className="action-row gap-2">
        <select
          className={field}
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          aria-label="Month"
        >
          {months.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
        <PrimaryButton onClick={() => setAdding(true)} className="shrink-0">
          Add Activity Payment
        </PrimaryButton>
      </div>
      <div className="filter-strip flex gap-2 overflow-x-auto">
        {["All", ...activities].map((a) => (
          <Chip key={a} active={act === a} onClick={() => setAct(a)}>
            {a}
          </Chip>
        ))}
      </div>
      {!demo && reportQuery.isPending ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Loading live payments…</p>
      ) : !demo && reportQuery.isError ? (
        <p role="alert" className="py-6 text-center text-sm text-destructive">
          {reportQuery.error instanceof Error
            ? reportQuery.error.message
            : "Unable to load live payments."}
        </p>
      ) : (
        <div className="record-grid gap-2.5">
          {list.map((payment) => {
            const student = students.find((item) => item.id === String(payment.studentId));
            const studentName =
              typeof payment.studentId === "string" && demo
                ? payment.studentId
                : (student?.name ?? `Student #${payment.studentId}`);
            const activityName = payment.description?.split(" · ")[0] || "Activity";
            return (
              <Card key={payment.id} className="flex items-center gap-3 p-3">
                <Avatar name={studentName} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-ink">{studentName}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {activityName} · Provider {inr(payment.providerShareAmount)} · School{" "}
                    {inr(payment.schoolShareAmount)}
                  </p>
                </div>
                <p className="shrink-0 text-[13px] font-bold text-ink">{inr(payment.amount)}</p>
              </Card>
            );
          })}
          {list.length === 0 && (
            <p className="py-6 text-center text-[13px] text-muted-foreground">
              No payments for this filter.
            </p>
          )}
        </div>
      )}
      {adding && (
        <ActivityPaymentForm
          month={month}
          share={share}
          students={students}
          demo={demo}
          onClose={() => setAdding(false)}
          onSave={(payment) => {
            if (demo) {
              appendPayment(demoLedgerOwner, payment, "activities");
            }
            setMonth(payment.month);
            setAdding(false);
            if (!demo) {
              void queryClient.invalidateQueries({
                queryKey: ["reports", "service-payments", "EXTRA_CURRICULAR"],
              });
            }
          }}
        />
      )}
    </>
  );
}

function ActivityPaymentForm({
  month,
  share,
  students,
  demo = false,
  onClose,
  onSave,
}: {
  month: string;
  share: number;
  students: FeeStudent[];
  demo?: boolean;
  onClose: () => void;
  onSave: (p: SavedActivity) => void;
}) {
  const months = activityMonths();
  const [f, setF] = useState({
    studentId: students[0]?.id ?? "",
    activity: "Chess",
    month,
    amount: "",
    paymentDate: reportToday(),
    paymentMethod: "Cash",
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const amt = Number(f.amount) || 0;

  const activityShare = share;

  const teacherAmount = (amt * activityShare) / 100;

  const schoolAmount = amt - teacherAmount;

  return (
    <Sheet title="Add Activity Payment" onClose={onClose}>
      <Label t="Student">
        <select
          className={field}
          value={f.studentId}
          onChange={(e) => setF({ ...f, studentId: e.target.value })}
        >
          {students.map((student) => (
            <option key={student.id} value={student.id}>
              {student.name}
            </option>
          ))}
        </select>
      </Label>

      <div className="grid grid-cols-2 gap-2">
        <Label t="Activity">
          <select
            className={field}
            value={f.activity}
            onChange={(e) =>
              setF({
                ...f,
                activity: e.target.value,
              })
            }
          >
            {activities.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </Label>

        <Label t="Month">
          <select
            className={field}
            value={f.month}
            onChange={(e) =>
              setF({
                ...f,
                month: e.target.value,
              })
            }
          >
            {months.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Label>
      </div>

      <Label t="Amount (₹)">
        <input
          className={field}
          inputMode="numeric"
          value={f.amount}
          onChange={(e) =>
            setF({
              ...f,
              amount: e.target.value.replace(/\D/g, ""),
            })
          }
        />
      </Label>

      <div className="grid grid-cols-2 gap-2">
        <Label t="Payment date">
          <input
            type="date"
            max={reportToday()}
            className={field}
            value={f.paymentDate}
            onChange={(e) => setF({ ...f, paymentDate: e.target.value })}
          />
        </Label>
        <Label t="Payment method">
          <select
            className={field}
            value={f.paymentMethod}
            onChange={(e) => setF({ ...f, paymentMethod: e.target.value })}
          >
            {paymentMethods.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Label>
      </div>

      <p className="text-[12px] text-muted-foreground">
        Teacher ({activityShare}%)
        <b className="text-ink"> {inr(teacherAmount)}</b>
        {" · "}
        School ({100 - activityShare}%)
        <b className="text-ink"> {inr(schoolAmount)}</b>
      </p>

      {formError && (
        <p role="alert" className="text-xs text-destructive">
          {formError}
        </p>
      )}
      <PrimaryButton
        className="w-full"
        disabled={saving || !f.studentId || !Number.isFinite(amt) || amt <= 0}
        onClick={async () => {
          const student = students.find((item) => item.id === f.studentId);
          if (!student) {
            setFormError("Select a valid student.");
            return;
          }
          setSaving(true);
          setFormError("");
          try {
            if (!demo) {
              const now = new Date();
              const paymentDateTime =
                f.paymentDate === reportToday()
                  ? new Date(now.getTime() - now.getTimezoneOffset() * 60000)
                      .toISOString()
                      .slice(0, 19)
                  : `${f.paymentDate}T00:00:00`;
              const response = await apiFetch("/api/service-payments", {
                method: "POST",
                body: JSON.stringify({
                  serviceType: "EXTRA_CURRICULAR",
                  studentId: Number(student.id),
                  amount: amt,
                  paymentDate: paymentDateTime,
                  paymentMethod: f.paymentMethod,
                  receiptNumber: `ACT-${crypto.randomUUID()}`,
                  description: `${f.activity} · ${f.month}`,
                  schoolSharePercent: 100 - activityShare,
                  providerSharePercent: activityShare,
                }),
              });
              const result = await response.json().catch(() => ({}));
              if (!response.ok)
                throw new Error(
                  result.message || result.error || `Payment save failed (${response.status}).`,
                );
            }
            onSave({
              id: `ap-${crypto.randomUUID()}`,
              teacherShare: activityShare,
              paidDate: f.paymentDate,
              studentName: student.name,
              activity: f.activity,
              month: f.month,
              amount: amt,
              registrationAmount: amt,
            });
            window.dispatchEvent(new Event("lexis-fees-updated"));
            onClose();
          } catch (error) {
            setFormError(error instanceof Error ? error.message : "Unable to save payment.");
          } finally {
            setSaving(false);
          }
        }}
      >
        {saving ? "Saving…" : "Save"}
      </PrimaryButton>
    </Sheet>
  );
}
