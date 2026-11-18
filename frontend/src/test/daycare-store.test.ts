<<<<<<< HEAD
import { beforeEach, describe, expect, it } from "vitest";
import { billCare, careCharge, careTotals, carePayments, checkInCare, completeCare, correctCare, emptyCareData, loadCareData, payCare, reconcileCare, saveCareData, type CareVisit } from "@/lib/daycare-store";
=======
>>>>>>> origin/master

import { useEffect, useState } from "react";
import {
  daycareBill,
  daycareRates,
  paymentMethods,
  type DayType,
} from "@/data/fees";
import { inRange, reportToday, type DateRange } from "./report-period";

export type CareSettings = {
  method: "Hourly" | "Daily" | "Monthly";
  rates: typeof daycareRates;
  daily?: number;
  monthly?: number;
  chargeAbsent?: boolean;
};

export type CarePayment = {
  id: string;
  amount: number;
  paidAt: string;
  method: string;
};

export type CareVisit = {
  id: string;
  feeId?: string;
  studentId: string;
  studentName: string;
  date: string;
  checkIn: string;
  checkOut?: string;
  status?: "Present" | "Absent";
  type: DayType;
  snacks: boolean;
  hours?: number;
  amount?: number;
  rate?: number;
  method?: CareSettings["method"];
  billingStatus: "Pending" | "Billed" | "Partially Paid" | "Paid";
  billedAt?: string;
  paidAt?: string;
  paymentMethod?: string;
  payments?: CarePayment[];
  billedAmount?: number;
  adjustments?: { id: string; date: string; amount: number }[];
  rateSettings?: CareSettings;
};

export type CareData = {
  settings: CareSettings;
  visits: CareVisit[];
};

const key = "playschool-daycare-register";
const event = "playschool-daycare-updated";

export const emptyCareData = (): CareData => ({
  settings: {
    method: "Hourly",
    rates: { ...daycareRates },
  },
  visits: [],
});

export function carePayments(v: CareVisit): CarePayment[] {
  return (
    v.payments ??
    (v.billingStatus === "Paid" && v.paidAt
      ? [
          {
            id: `RCPT-${v.id}`,
            amount: v.amount ?? 0,
            paidAt: v.paidAt,
            method: v.paymentMethod ?? "Cash",
          },
        ]
      : [])
  );
}

export const carePaid = (v: CareVisit) =>
  carePayments(v).reduce((n, p) => n + p.amount, 0);

export const careBalance = (v: CareVisit) =>
  Math.max(0, (v.amount ?? 0) - carePaid(v));

export const careCredit = (v: CareVisit) =>
  Math.max(0, carePaid(v) - (v.amount ?? 0));

export function loadCareData(): CareData {
  if (typeof window === "undefined") return emptyCareData();

  try {
    const data = JSON.parse(
      window.localStorage.getItem(key) ?? "null",
    );

    return data && Array.isArray(data.visits) && data.settings
      ? data
      : emptyCareData();
  } catch {
    return emptyCareData();
  }
}

export function saveCareData(data: CareData) {
  window.localStorage.setItem(key, JSON.stringify(data));
  window.dispatchEvent(new Event(event));
}

export function useCareData() {
  const [data, setData] = useState<CareData>(emptyCareData);

  useEffect(() => {
    const sync = () => setData(loadCareData());

    sync();

    window.addEventListener(event, sync);
    window.addEventListener("storage", sync);

    return () => {
      window.removeEventListener(event, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return {
    data,
    update: (fn: (latest: CareData) => CareData) =>
      saveCareData(fn(loadCareData())),
  };
}

export function localCareTime(iso: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));

  const p = (k: string) =>
    parts.find((v) => v.type === k)?.value ?? "";

  return `${p("year")}-${p("month")}-${p("day")}T${p("hour")}:${p("minute")}`;
}

export function careTimestamp(local: string) {
  const d = new Date(`${local}:00+05:30`);

  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local) ||
    !Number.isFinite(d.getTime()) ||
    localCareTime(d.toISOString()) !== local
  ) {
    throw new Error("Enter a valid date and time.");
  }

  return d.toISOString();
}

export function careCharge(
  visit: CareVisit,
  settings: CareSettings,
  existing: CareVisit[] = [],
) {
  const start = Date.parse(visit.checkIn);
  const end = Date.parse(visit.checkOut ?? "");

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    end <= start
  ) {
    throw new Error("Check-out must be after check-in.");
  }

  const rate =
    settings.method === "Hourly"
      ? settings.rates?.hourly
      : settings.method === "Daily"
        ? settings.daily
        : settings.method === "Monthly"
          ? settings.monthly
          : undefined;

  if (
    !settings.rates ||
    rate === undefined ||
    !Number.isFinite(rate) ||
    rate <= 0
  ) {
    throw new Error(
      "Set a valid daycare billing method and rate in Fees → Daycare.",
    );
  }

  if (
    [
      settings.rates.saturday,
      settings.rates.holiday,
      settings.rates.snacks,
    ].some((r) => r === undefined)
  ) {
    throw new Error(
      "Configure the Saturday, holiday and snacks rates in Fees → Daycare.",
    );
  }

  if (
    Object.values(settings.rates).some(
      (r) => !Number.isFinite(r) || r < 0,
    )
  ) {
    throw new Error("Daycare rates cannot be negative.");
  }

  const hours = (end - start) / 3600000;

  if (visit.status === "Absent" && !settings.chargeAbsent) {
    return {
      hours: 0,
      amount: 0,
      rate,
      method: settings.method,
    };
  }

  const extras =
    visit.status === "Absent"
      ? 0
      : daycareBill(
          [
            {
              date: visit.date,
              checkIn: "00:00",
              checkOut: "00:00",
              type: visit.type,
              snacks: visit.snacks,
            },
          ],
          settings.rates,
        ).total;

  const charged = existing.some(
    (v) =>
      v.id !== visit.id &&
      v.studentId === visit.studentId &&
      v.method === settings.method &&
      (v.amount ?? 0) > 0 &&
      (settings.method === "Daily"
        ? v.date === visit.date
        : v.date.slice(0, 7) === visit.date.slice(0, 7)),
  );

  const amount = Math.round(
    settings.method === "Hourly"
      ? hours * rate + extras
      : (charged ? 0 : rate) + extras,
  );

  return {
    hours,
    amount,
    rate,
    method: settings.method,
  };
}

// Reconcile the same session-linked fee, retaining original
// bills and immutable receipt amounts.
export function reconcileCare(data: CareData): CareData {
  const processed: CareVisit[] = [];

  const ordered = [...data.visits].sort(
    (a, b) =>
      a.checkIn.localeCompare(b.checkIn) ||
      a.id.localeCompare(b.id),
  );

  for (const v of ordered) {
    if (!v.checkOut) {
      processed.push(v);
      continue;
    }

    const payments = carePayments(v);

    const settings =
      v.rateSettings ??
      (v.method && v.rate !== undefined
        ? {
            ...data.settings,
            method: v.method,
            rates: {
              ...data.settings.rates,
              hourly:
                v.method === "Hourly"
                  ? v.rate
                  : data.settings.rates.hourly,
            },
            daily:
              v.method === "Daily"
                ? v.rate
                : data.settings.daily,
            monthly:
              v.method === "Monthly"
                ? v.rate
                : data.settings.monthly,
          }
        : data.settings);

    const charge = careCharge(v, settings, processed);

    const adjustments = [...(v.adjustments ?? [])];

    if (
      v.billedAmount !== undefined &&
      v.amount !== undefined &&
      v.amount !== charge.amount
    ) {
      adjustments.push({
        id: `ADJ-${crypto.randomUUID()}`,
        date: new Date().toISOString(),
        amount: charge.amount - v.amount,
      });
    }

    const paid = payments.reduce(
      (n, p) => n + p.amount,
      0,
    );

    processed.push({
      ...v,
      ...charge,
      payments,
      rateSettings: settings,
      feeId: v.feeId ?? `FEE-${v.id}`,
      billedAmount: v.billedAmount ?? v.amount ?? charge.amount,
      adjustments,
      billingStatus:
        paid > 0
          ? paid >= charge.amount
            ? "Paid"
            : "Partially Paid"
          : "Pending",
    });
  }

  return {
    ...data,
    visits: data.visits.map(
      (v) => processed.find((r) => r.id === v.id) ?? v,
    ),
  };
}

export function checkInCare(
  data: CareData,
  student: { id: string; name: string },
  now = new Date(),
  type: DayType = "Weekday",
  snacks = false,
): CareData {
  if (
    !Number.isFinite(now.getTime()) ||
    now.getTime() > Date.now()
  ) {
    throw new Error(
      "Check-in must be a valid time, not in the future.",
    );
  }

  if (
    data.visits.some(
      (v) => v.studentId === student.id && !v.checkOut,
    )
  ) {
    throw new Error(
      "This child already has an active check-in.",
    );
  }

  if (
    data.visits.some(
      (v) =>
        v.studentId === student.id &&
        v.checkOut &&
        Date.parse(v.checkOut) > now.getTime(),
    )
  ) {
    throw new Error(
      "Check-in cannot overlap an earlier visit.",
    );
  }

  const visit: CareVisit = {
    id: `CARE-${crypto.randomUUID()}`,
    studentId: student.id,
    studentName: student.name,
    date: reportToday(now),
    checkIn: now.toISOString(),
    status: "Present",
    type,
    snacks,
    billingStatus: "Pending",
  };

  return {
    ...data,
    visits: [...data.visits, visit],
  };
}

export function completeCare(
  data: CareData,
  id: string,
  checkOut = new Date().toISOString(),
): CareData {
  const visit = data.visits.find((r) => r.id === id);

  if (!visit) {
    throw new Error("Attendance record not found.");
  }

  // A completed visit cannot be checked out a second time.
  if (visit.checkOut) {
    throw new Error(
      "This visit is already checked out. Use Correct time.",
    );
  }

  if (Date.parse(checkOut) > Date.now()) {
    throw new Error("Check-out cannot be in the future.");
  }

  return correctCare(
    data,
    id,
    visit.checkIn,
    checkOut,
  );
}

export function correctCare(
  data: CareData,
  id: string,
  checkIn: string,
  checkOut?: string,
  status: "Present" | "Absent" = "Present",
): CareData {
  const v = data.visits.find((r) => r.id === id);

  if (!v) {
    throw new Error("Attendance record not found.");
  }

  // Once billed, attendance times are locked.
  if (v.billedAt) {
    throw new Error(
      "Only unbilled visits can have their times corrected.",
    );
  }

  if (
    Date.parse(checkIn) > Date.now() ||
    !Number.isFinite(Date.parse(checkIn)) ||
    (checkOut &&
      (!Number.isFinite(Date.parse(checkOut)) ||
        Date.parse(checkOut) > Date.now()))
  ) {
    throw new Error(
      "Enter valid attendance times, not in the future.",
    );
  }

  if (v.checkOut && !checkOut) {
    throw new Error(
      "A completed visit needs a check-out time.",
    );
  }

  const end = checkOut ? Date.parse(checkOut) : Infinity;

  if (
    data.visits.some(
      (r) =>
        r.id !== id &&
        r.studentId === v.studentId &&
        r.status !== "Absent" &&
        status !== "Absent" &&
        Date.parse(r.checkIn) < end &&
        (r.checkOut
          ? Date.parse(r.checkOut)
          : Infinity) > Date.parse(checkIn),
    )
  ) {
    throw new Error(
      "This time overlaps another visit for the child.",
    );
  }

  // Capture old legacy receipts before recalculating their fee.
  const next: CareVisit = {
    ...v,
    payments: carePayments(v),
    checkIn,
    checkOut,
    status,
    date: reportToday(new Date(checkIn)),
  };

  return reconcileCare({
    ...data,
    visits: data.visits.map(
      (r) => (r.id === id ? next : r),
    ),
  });
<<<<<<< HEAD
  it("repeated saves preserve one fee and payments reject excess collection", () => {
    const d = completed(), id = first(d).id;
    expect(completeCare(d, id, end)).toEqual(d);
    const b = billCare(d, id); expect(billCare(b, id)).toEqual(b);
    const paid = payCare(b, id, "Cash"); expect(() => payCare(paid, id, "Cash")).toThrow("outstanding balance"); expect(paid.visits).toHaveLength(1);
  });
  it("rejects overlapping time corrections", () => {
    let d = completed(); d = checkInCare(d, student, new Date("2025-10-01T06:00:00Z"));
    expect(() => correctCare(d, first(d).id, start.toISOString(), "2025-10-01T06:30:00Z")).toThrow("overlaps");
  });
  it("corrects billed attendance without duplicating its fee", () => { const done = completed(); const corrected = correctCare(billCare(done, first(done).id), first(done).id, start.toISOString(), "2025-10-01T06:00:00Z"); expect(corrected.visits).toHaveLength(1); expect(first(corrected).feeId).toBe(first(done).feeId); expect(first(corrected).amount).toBe(300); });
  it("restores attendance and billing/payment snapshots", () => { const d = completed(); const paid = payCare(billCare(d, first(d).id), first(d).id, "Cash"); saveCareData(paid); expect(loadCareData()).toEqual(paid); });
  it("collections use payment date while pending charges use care date", () => {
    const d = completed(), id = first(d).id;
    expect(careTotals(d.visits)).toMatchObject({ collected: 0, pending: 250 });
    const paid = payCare(billCare(d, id), id, "Cash", new Date("2025-11-02T06:00:00Z"));
    expect(careTotals(paid.visits, { start: "2025-10-01", end: "2025-11-01" })).toMatchObject({ charges: 250, collected: 0, pending: 0 });
    expect(careTotals(paid.visits, { start: "2025-11-01", end: "2025-12-01" }).collected).toBe(250);
  });
  it("rejects missing method and invalid hourly rates", () => { const v: CareVisit = first(completed()); expect(() => careCharge(v, { ...emptyCareData().settings, rates: { ...emptyCareData().settings.rates, hourly: 0 } })).toThrow("rate"); });
  it("automatically links the stable attendance ID to a fee ID", () => { const d = completed(); expect(first(d).feeId).toBe(`FEE-${first(d).id}`); expect(first(d).billingStatus).toBe("Pending"); expect(reconcileCare(d)).toEqual(d); });
  it("partial payments reduce balance and only received amounts are collected", () => { const d = completed(); const paid = payCare(d, first(d).id, "Cash", new Date("2025-10-02T06:00:00Z"), 100, "partial-1"); expect(first(paid).billingStatus).toBe("Partially Paid"); expect(careTotals(paid.visits)).toMatchObject({ collected: 100, pending: 150 }); expect(payCare(paid, first(paid).id, "Cash", new Date(), 100, "partial-1")).toEqual(paid); });
  it("paid edits retain receipt amount and create debit adjustment", () => { let d = completed(); const id = first(d).id; d = payCare(d, id, "Cash"); const p = carePayments(first(d)); d = correctCare(d, id, start.toISOString(), "2025-10-01T06:00:00Z"); expect(carePayments(first(d))).toEqual(p); expect(first(d).adjustments?.map((a) => a.amount)).toEqual([50]); expect(careTotals(d.visits)).toMatchObject({ collected: 250, pending: 50 }); expect(reconcileCare(d)).toEqual(d); });
  it("Present to Absent reverses unpaid attendance charge", () => { const d = completed(); const absent = correctCare(d, first(d).id, start.toISOString(), end, "Absent"); expect(first(absent).amount).toBe(0); expect(careTotals(absent.visits).pending).toBe(0); });
  it("paid absence preserves payments and records unapplied credit", () => { const d = completed(); const paid = payCare(d, first(d).id, "Cash"); const absent = correctCare(paid, first(d).id, start.toISOString(), end, "Absent"); expect(careTotals(absent.visits)).toMatchObject({ charges: 0, collected: 250, pending: 0, credit: 250 }); expect(first(absent).adjustments?.map((a) => a.amount)).toEqual([-250]); });
  it("absent billing is allowed only by explicit rate policy", () => { const d = checkInCare(emptyCareData(), student, start); d.settings.chargeAbsent = true; const absent = correctCare(d, first(d).id, start.toISOString(), end, "Absent"); expect(first(absent).amount).toBe(250); });
  it("monthly package is charged once per student and period", () => { let d = emptyCareData(); d.settings = { ...d.settings, method: "Monthly", monthly: 5000 }; d = checkInCare(d, student, start); d = completeCare(d, first(d).id, end); d = checkInCare(d, student, new Date("2025-10-02T03:00:00Z")); const second = d.visits[1]; if (!second) throw new Error("Missing visit"); d = completeCare(d, second.id, "2025-10-02T05:30:00Z"); expect(d.visits.map((v) => v.amount)).toEqual([5000, 0]); expect(reconcileCare(d)).toEqual(d); });
  it("daily charge moves to remaining Present session after absence", () => { let d = emptyCareData(); d.settings = { ...d.settings, method: "Daily", daily: 600 }; d = checkInCare(d, student, start); d = completeCare(d, first(d).id, end); d = checkInCare(d, student, new Date("2025-10-01T06:00:00Z")); const second = d.visits[1]; if (!second) throw new Error("Missing visit"); d = completeCare(d, second.id, "2025-10-01T07:00:00Z"); d = correctCare(d, first(d).id, start.toISOString(), end, "Absent"); expect(d.visits.map((v) => v.amount)).toEqual([0, 600]); });
  it("rejects invalid times and missing monthly rate", () => { const d = completed(); expect(() => correctCare(d, first(d).id, start.toISOString(), "bad")).toThrow("valid attendance"); expect(() => careCharge(first(d), { ...d.settings, method: "Monthly" })).toThrow("rate"); });
});
=======
}

export function billCare(
  data: CareData,
  id: string,
  now = new Date(),
): CareData {
  const v = data.visits.find((r) => r.id === id);

  if (!v?.checkOut || v.amount === undefined) {
    throw new Error(
      "Complete valid check-out before billing.",
    );
  }

  // Preserve existing idempotent billing behavior.
  if (v.billedAt) {
    return data;
  }

  return {
    ...data,
    visits: data.visits.map((r) =>
      r.id === id
        ? {
            ...r,
            billedAt: now.toISOString(),
            billedAmount: r.billedAmount ?? r.amount,
          }
        : r,
    ),
  };
}

export function payCare(
  data: CareData,
  id: string,
  method: string,
  now = new Date(),
  amount?: number,
  paymentId = `RCPT-${crypto.randomUUID()}`,
): CareData {
  const v = data.visits.find((r) => r.id === id);

  if (!v?.checkOut || v.amount === undefined) {
    throw new Error(
      "Complete valid check-out before recording payment.",
    );
  }

  if (carePayments(v).some((p) => p.id === paymentId)) {
    return data;
  }

  if (!paymentMethods.some((m) => m === method)) {
    throw new Error("Select a valid payment method.");
  }

  const balance = careBalance(v);

  // Prevent another payment after the outstanding balance is zero.
  if (balance <= 0) {
    throw new Error(
      "Generate a new bill before recording another payment.",
    );
  }

  const received = amount ?? balance;

  if (
    !Number.isFinite(received) ||
    received <= 0 ||
    received > balance
  ) {
    throw new Error(
      "Enter a payment greater than zero and no more than the outstanding balance.",
    );
  }

  if (
    !Number.isFinite(now.getTime()) ||
    now.getTime() > Date.now()
  ) {
    throw new Error(
      "Enter a valid payment date, not in the future.",
    );
  }

  const payments = [
    ...carePayments(v),
    {
      id: paymentId,
      amount: received,
      paidAt: now.toISOString(),
      method,
    },
  ];

  return {
    ...data,
    visits: data.visits.map((r) =>
      r.id === id
        ? {
            ...r,
            payments,
            paidAt: now.toISOString(),
            paymentMethod: method,
            billingStatus:
              received === balance
                ? "Paid"
                : "Partially Paid",
          }
        : r,
    ),
  };
}

export function careTotals(
  visits: CareVisit[],
  range?: DateRange,
) {
  const rows = visits.filter(
    (v) =>
      v.checkOut &&
      (!range || inRange(v.date, range)),
  );

  const collected = visits
    .flatMap(carePayments)
    .filter(
      (p) =>
        !range ||
        inRange(reportToday(new Date(p.paidAt)), range),
    )
    .reduce((n, p) => n + p.amount, 0);

  return {
    charges: rows.reduce(
      (n, v) => n + (v.amount ?? 0),
      0,
    ),
    pending: rows.reduce(
      (n, v) => n + careBalance(v),
      0,
    ),
    credit: rows.reduce(
      (n, v) => n + careCredit(v),
      0,
    ),
    collected,
  };
}
>>>>>>> origin/master
