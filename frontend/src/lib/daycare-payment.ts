import { type DayType } from "@/data/fees";
import {
  careTimestamp,
  hasCareCharge,
  payCare,
  type CareData,
  type CareSettings,
  type CareVisit,
} from "./daycare-store";
import { reportToday } from "./report-period";

export type DaycarePaymentDetails = {
  method: CareSettings["method"];
  date: string;
  month: string;
  quantity: number;
  type: DayType;
  snacks: boolean;
  absent: boolean;
};

// Daycare billing method and automatic amount calculation from committed rates.
export function calculateDaycareAmount(settings: CareSettings, details: DaycarePaymentDetails) {
  const { method, quantity, type, snacks, absent } = details;
  if (!["Hourly", "Daily", "Monthly"].includes(method))
    throw new Error("Select a valid billing method.");
  if (
    !Number.isFinite(quantity) ||
    quantity <= 0 ||
    (method === "Daily" && !Number.isInteger(quantity))
  )
    throw new Error(
      method === "Daily"
        ? "Enter a whole number of days greater than zero."
        : "Enter hours greater than zero.",
    );
  const rate =
    method === "Monthly"
      ? settings.monthly
      : method === "Daily"
        ? settings.daily
        : type === "Saturday"
          ? settings.rates.saturday
          : type === "Holiday"
            ? settings.rates.holiday
            : settings.rates.hourly;
  if (rate === undefined || !Number.isFinite(rate) || rate <= 0)
    throw new Error("Save a valid rate for the selected billing method and care type first.");
  if (snacks && (!Number.isFinite(settings.rates.snacks) || settings.rates.snacks < 0))
    throw new Error("Save a valid snacks rate first.");
  if (absent && !settings.chargeAbsent) return { rate, amount: 0 };
  const units = method === "Monthly" ? 1 : quantity;
  const snackUnits = method === "Daily" ? quantity : 1;
  return {
    rate,
    amount:
      Math.round(
        (units * rate + (snacks && !absent ? snackUnits * settings.rates.snacks : 0)) * 100,
      ) / 100,
  };
}

export function validateDaycareSettings(settings: CareSettings) {
  if (!["Hourly", "Daily", "Monthly"].includes(settings.method))
    throw new Error("Select a valid billing method.");
  if (
    Object.values(settings.rates).some((rate) => !Number.isFinite(rate) || rate < 0) ||
    [settings.daily, settings.monthly].some(
      (rate) => rate !== undefined && (!Number.isFinite(rate) || rate < 0),
    )
  )
    throw new Error("Daycare rates cannot be negative or invalid.");
  calculateDaycareAmount(settings, {
    method: settings.method,
    quantity: 1,
    type: "Weekday",
    snacks: false,
    absent: false,
    date: "",
    month: "",
  });
}

// Save a billing-only record and immutable receipt without inventing attendance.
export function addDaycarePayment(
  data: CareData,
  student: { id: string; name: string },
  details: DaycarePaymentDetails,
  received: number,
  paymentMethod: string,
  requestId: string,
  now = new Date(),
): CareData {
  if (data.visits.some((v) => v.id === requestId)) return data;
  if (!student.id || !student.name) throw new Error("Select a student.");
  const date = details.method === "Monthly" ? `${details.month}-01` : details.date;
  careTimestamp(`${date}T00:00`);
  if (date > reportToday(now))
    throw new Error("Select a daycare date or billing month that is not in the future.");
  const charge = calculateDaycareAmount(data.settings, details);
  if (charge.amount === 0)
    throw new Error("Absent attendance is not charged under the saved settings.");
  const days = details.method === "Daily" ? details.quantity : 1;
  const end = new Date(`${date}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + days);
  const endDate = end.toISOString().slice(0, 10);
  if (
    details.method === "Daily" &&
    new Date(end.getTime() - 86400000).toISOString().slice(0, 10) > reportToday(now)
  )
    throw new Error("The selected days cannot extend into the future.");
  const overlaps = data.visits.some((v) => {
    if (v.studentId !== student.id || !hasCareCharge(v) || (v.amount ?? 0) <= 0) return false;
    const vEnd = new Date(`${v.date}T00:00:00Z`);
    vEnd.setUTCDate(
      vEnd.getUTCDate() + (v.billingDetails?.method === "Daily" ? v.billingDetails.quantity : 1),
    );
    if (details.method === "Monthly" || v.method === "Monthly")
      return (
        v.date.slice(0, 7) >= date.slice(0, 7) &&
        v.date.slice(0, 7) <= new Date(end.getTime() - 86400000).toISOString().slice(0, 7)
      );
    return v.date < endDate && vEnd.toISOString().slice(0, 10) > date;
  });
  if (overlaps)
    throw new Error(
      "A daycare bill already exists for this student and period. Record payment against the existing bill instead.",
    );
  const visit: CareVisit = {
    id: requestId,
    feeId: `FEE-${requestId}`,
    studentId: student.id,
    studentName: student.name,
    date,
    checkIn: "",
    status: details.absent ? "Absent" : "Present",
    type: details.type,
    snacks: details.snacks,
    ...charge,
    method: details.method,
    billingStatus: "Pending",
    billedAt: now.toISOString(),
    billedAmount: charge.amount,
    rateSettings: structuredClone(data.settings),
    payments: [],
    billingDetails: {
      method: details.method,
      quantity: details.quantity,
      month: details.month,
      absent: details.absent,
    },
  };
  return payCare(
    { ...data, visits: [...data.visits, visit] },
    visit.id,
    paymentMethod,
    now,
    received,
    `RCPT-${requestId}`,
  );
}
