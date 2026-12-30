import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  feeStructure,
  dueDates,
  type FeeRecord,
  type Payment,
  type ActivityPayment,
} from "@/data/fees";
import { reportToday, validDate } from "@/lib/report-period";
import { apiFetch, getSessionOwner, AUTH_CHANGED_EVENT } from "@/lib/session";
import { hasLocalDemoSession } from "@/lib/local-demo";
import { loadStudents } from "@/lib/student-store";

export type SavedActivity = ActivityPayment & { teacherShare: number; paidDate: string };
export type FeeLedger = { school: Payment[]; activities: SavedActivity[] };
export const feeEvent = "lexis-fees-updated";
const key = (owner: string) => `lexis-fee-ledger-v1:${owner}`;

// Demo sessions have no JWT, so every demo feature shares one fixed ledger
// owner; the dashboard reads the same key the Fees module writes.
export const demoLedgerOwner = "local-demo";
export function feeLedgerOwner(): string | null {
  return getSessionOwner() ?? (hasLocalDemoSession() ? demoLedgerOwner : null);
}

export function readLedger(owner: string): FeeLedger {
  const raw = localStorage.getItem(key(owner));
  if (!raw) return { school: [], activities: [] };
  const data = JSON.parse(raw) as FeeLedger;
  if (!Array.isArray(data.school) || !Array.isArray(data.activities))
    throw new Error("Invalid fee ledger");
  return data;
}

export function appendPayment(
  owner: string,
  payment: Payment | SavedActivity,
  kind: "school" | "activities",
) {
  const ledger = readLedger(owner);
  if (!Number.isFinite(payment.amount) || payment.amount < 0) throw new Error("Invalid amount");
  if (kind === "school") {
    const p = payment as Payment;
    if (
      !validDate(p.date) ||
      p.date > reportToday() ||
      !Number.isFinite(p.discount) ||
      p.discount < 0 ||
      p.amount + p.discount <= 0
    )
      throw new Error("Invalid payment date or amount");
    if (ledger.school.some((x) => x.id === p.id)) throw new Error("Payment already saved");
    ledger.school.push(p);
  } else {
    const p = payment as SavedActivity;
    if (
      p.amount <= 0 ||
      !p.studentName ||
      !Number.isFinite(p.teacherShare) ||
      p.teacherShare < 0 ||
      p.teacherShare > 100
    )
      throw new Error("Invalid activity payment");
    if (ledger.activities.some((x) => x.id === p.id)) throw new Error("Payment already saved");
    ledger.activities.push(p);
  }
  localStorage.setItem(key(owner), JSON.stringify(ledger));
  window.dispatchEvent(new Event(feeEvent));
}

export type FeeStudent = { id: string; name: string; className: string };

type BackendStudent = {
  id?: number | string;
  studentName?: string | null;
  className?: string | null;
  status?: string | null;
};

export async function loadFeeStudents(signal: AbortSignal): Promise<FeeStudent[]> {
  const response = await apiFetch("/api/students", { signal });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  const rows = (await response.json()) as BackendStudent[];
  return rows
    .filter((row) => row.status === "Active")
    .map((row) => ({
      id: String(row.id ?? ""),
      name: row.studentName ?? "",
      className: row.className ?? "Play Group",
    }));
}

export function buildFees(students: FeeStudent[], payments: Payment[]): FeeRecord[] {
  return students.flatMap((s) =>
    feeStructure
      .filter((f) => f.program === s.className)
      .map((f) => {
        const id = `${s.id}-${f.id}`;
        const rows = payments.filter((p) => p.feeId === id);
        return {
          id,
          studentId: s.id,
          studentName: s.name,
          className: s.className,
          feeStructureId: f.id,
          feeType: f.feeType,
          total: f.amount,
          dueDate: dueDates[f.feeType] ?? "",
          paid: rows.reduce((n, p) => n + p.amount, 0),
          discount: rows.reduce((n, p) => n + p.discount, 0),
        };
      }),
  );
}

export function pendingSchool(students: FeeStudent[], payments: Payment[]): number | null {
  const eligibleStudents = students.filter((student) =>
    feeStructure.some((fee) => fee.program === student.className),
  );

  if (students.length > 0 && eligibleStudents.length === 0) {
    return null;
  }

  return eligibleStudents.reduce((sum, student) => {
    const total = feeStructure
      .filter((fee) => fee.program === student.className && fee.feeType !== "Annual")
      .reduce((amount, fee) => amount + fee.amount, 0);

    const credits = payments
      .filter((payment) => payment.studentId === student.id)
      .reduce((amount, payment) => amount + payment.amount + payment.discount, 0);

    return sum + Math.max(0, total - credits);
  }, 0);
}

export const schoolShare = (p: SavedActivity) =>
  Math.round(p.amount * (100 - p.teacherShare)) / 100;

export function useFeeLedger() {
  const isDemo = hasLocalDemoSession();
  const [owner, setOwner] = useState<string | null>(() =>
    isDemo ? demoLedgerOwner : feeLedgerOwner(),
  );
  const [demoLedger, setDemoLedger] = useState<FeeLedger>(() =>
    isDemo ? readLedger(demoLedgerOwner) : { school: [], activities: [] },
  );
  const [demoStudents, setDemoStudents] = useState<FeeStudent[]>(() =>
    isDemo
      ? loadStudents()
          .filter((s) => s.status === "Active")
          .map((s) => ({ id: String(s.id), name: s.name, className: s.className }))
      : [],
  );

  useEffect(() => {
    const sync = () => {
      if (hasLocalDemoSession()) {
        setOwner(demoLedgerOwner);
        setDemoLedger(readLedger(demoLedgerOwner));
        setDemoStudents(
          loadStudents()
            .filter((s) => s.status === "Active")
            .map((s) => ({ id: String(s.id), name: s.name, className: s.className })),
        );
      } else {
        setOwner(feeLedgerOwner());
      }
    };
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(AUTH_CHANGED_EVENT, sync);
    window.addEventListener(feeEvent, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(AUTH_CHANGED_EVENT, sync);
      window.removeEventListener(feeEvent, sync);
    };
  }, []);

  const students = useQuery({
    queryKey: ["fee-students", owner],
    enabled: !isDemo && !!owner,
    queryFn: ({ signal }) => loadFeeStudents(signal),
    refetchOnMount: "always",
    refetchInterval: 5000,
  });
  return {
    owner,
    students: isDemo ? demoStudents : (students.data ?? []),
    ledger: isDemo ? demoLedger : ({ school: [], activities: [] } as FeeLedger),
    ready: isDemo ? true : !!owner && students.isSuccess,
  };
}

export function activityMonths() {
  const today = reportToday();
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7)) - 1;
  return Array.from({ length: 25 }, (_, i) =>
    new Date(year, month - 12 + i, 1).toLocaleDateString("en-GB", {
      month: "short",
      year: "numeric",
    }),
  );
}
