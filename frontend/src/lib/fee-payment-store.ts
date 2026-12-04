import { apiRequest } from "@/api";

export type FeePayment = {
  id: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  studentId: string;
  feeStructureId: string;
};

function requiredId(value: unknown, field: string): string {
  if (
    (typeof value !== "string" && typeof value !== "number") ||
    !/^[1-9]\d*$/.test(String(value).trim()) ||
    !Number.isSafeInteger(Number(value))
  ) {
    throw new Error(`Invalid fee payment ${field}.`);
  }

  return String(value).trim();
}

function mapFeePayment(value: unknown): FeePayment {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Invalid fee payment record.");
  }

  const row = value as Record<string, unknown>;
  const amount = Number(row.amount);

  if (
    row.amount === null ||
    row.amount === undefined ||
    (typeof row.amount !== "number" && typeof row.amount !== "string") ||
    (typeof row.amount === "string" && !row.amount.trim()) ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    throw new Error("Invalid fee payment amount.");
  }

  if (typeof row.paymentDate !== "string" || !Number.isFinite(Date.parse(row.paymentDate))) {
    throw new Error("Invalid fee payment date.");
  }

  if (typeof row.paymentMethod !== "string" || !row.paymentMethod.trim()) {
    throw new Error("Invalid fee payment method.");
  }

  return {
    id: requiredId(row.id, "ID"),
    amount,
    paymentDate: row.paymentDate,
    paymentMethod: row.paymentMethod.trim(),
    studentId: requiredId(row.studentId, "student ID"),
    feeStructureId: requiredId(row.feeStructureId, "fee structure ID"),
  };
}

export async function loadFeePayments(): Promise<FeePayment[]> {
  const rows = await apiRequest<unknown>("/fee-payments");

  if (!Array.isArray(rows)) {
    throw new Error("Invalid fee payment response from server.");
  }

  return rows.map(mapFeePayment);
}
