import { useEffect, useState } from "react";
import { daycareBill, daycareRates, paymentMethods, type DayType } from "@/data/fees";
import { hasLocalDemoSession } from "@/lib/local-demo";
import { apiFetch } from "@/lib/session";
import { inRange, reportToday, type DateRange } from "./report-period";

export type CareSettings = {
  method: "Hourly" | "Daily" | "Monthly";
  rates: typeof daycareRates;
  daily?: number | undefined;
  monthly?: number | undefined;
  chargeAbsent?: boolean;
};
export type CarePayment = { id: string; amount: number; paidAt: string; method: string };
export type CareVisit = {
  // Manual daycare bills keep calculation details separate from attendance timestamps.
  billingDetails?: {
    method: CareSettings["method"];
    quantity: number;
    month: string;
    absent: boolean;
  };
  id: string;
  feeId?: string;
  studentId: string;
  studentName: string;
  date: string;
  checkIn: string;
  checkOut?: string | undefined;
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
  billedAmount?: number | undefined;
  adjustments?: { id: string; date: string; amount: number }[];
  rateSettings?: CareSettings;
};
export type CareData = { settings: CareSettings; visits: CareVisit[] };
const key = "playschool-daycare-register";
const event = "playschool-daycare-updated";
const settingsEvent = "playschool-daycare-settings-updated";
export const emptyCareData = (): CareData => ({
  // Pure calculation/test fixture defaults. Runtime hook below never uses these
  // as live pricing; it starts unconfigured and fetches the server settings.
  settings: { method: "Hourly", rates: { ...daycareRates } },
  visits: [],
});
const unconfiguredSettings = (): CareSettings => ({
  method: "Hourly",
  rates: { hourly: 0, saturday: 0, holiday: 0, snacks: 0 },
  daily: 0,
  monthly: 0,
  chargeAbsent: false,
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
export const carePaid = (v: CareVisit) => carePayments(v).reduce((n, p) => n + p.amount, 0);
export const careBalance = (v: CareVisit) => Math.max(0, (v.amount ?? 0) - carePaid(v));
export const careCredit = (v: CareVisit) => Math.max(0, carePaid(v) - (v.amount ?? 0));
export const hasCareCharge = (v: CareVisit) => Boolean(v.checkOut || v.billingDetails);
export function loadCareData(): CareData {
  if (typeof window === "undefined") return emptyCareData();
  try {
    const data = JSON.parse(window.localStorage.getItem(key) ?? "null");
    if (data && Array.isArray(data.visits)) {
      return data.settings ? data : { ...emptyCareData(), visits: data.visits };
    }
    return emptyCareData();
  } catch {
    return emptyCareData();
  }
}
export function saveCareData(data: CareData) {
  // Legacy helper for pure local calculations/tests. The live React hook below
  // writes only visits and never uses locally stored settings as authority.
  window.localStorage.setItem(key, JSON.stringify(data));
  window.dispatchEvent(new Event(event));
}

type DaycareSettingsApi = {
  method: CareSettings["method"];
  hourly: number;
  saturday: number;
  holiday: number;
  snacks: number;
  daily: number;
  monthly: number;
  chargeAbsent: boolean;
};

export function useCareData() {
  const [data, setData] = useState<CareData>(() => ({
    settings: unconfiguredSettings(),
    visits: [],
  }));
  const [settingsReady, setSettingsReady] = useState(false);
  const [settingsConfigured, setSettingsConfigured] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [visitsReady, setVisitsReady] = useState(false);
  const [visitsError, setVisitsError] = useState("");

  const loadVisits = async () => {
    const response = await apiFetch("/api/daycare/attendance");
    const body = await response.json().catch(() => []);
    if (!response.ok) {
      throw new Error(body?.message || `Unable to load daycare attendance (${response.status}).`);
    }
    if (!Array.isArray(body)) {
      throw new Error("Invalid daycare attendance response from server.");
    }
    return body as CareVisit[];
  };

  useEffect(() => {
    let active = true;
    if (hasLocalDemoSession()) {
      const local = loadCareData();
      setData(local);
      setSettingsConfigured(true);
      setSettingsReady(true);
      setSettingsError("");
      setVisitsReady(true);
      setVisitsError("");
      const refreshLocal = () => setData(loadCareData());
      window.addEventListener("playschool-daycare-updated", refreshLocal);
      window.addEventListener("playschool-daycare-settings-updated", refreshLocal);
      return () => {
        active = false;
        window.removeEventListener("playschool-daycare-updated", refreshLocal);
        window.removeEventListener("playschool-daycare-settings-updated", refreshLocal);
      };
    }
    const syncSettings = async () => {
      try {
        const response = await apiFetch("/api/daycare/settings");
        if (response.status === 404) {
          if (active) {
            setData((current) => ({ ...current, settings: unconfiguredSettings() }));
            setSettingsConfigured(false);
            setSettingsReady(true);
            setSettingsError("");
          }
          return;
        }
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(body.message || `Unable to load daycare rates (${response.status}).`);
        }
        const settings = body as DaycareSettingsApi;
        if (!active) return;
        setData((current) => ({
          ...current,
          settings: {
            method: settings.method,
            rates: {
              hourly: Number(settings.hourly),
              saturday: Number(settings.saturday),
              holiday: Number(settings.holiday),
              snacks: Number(settings.snacks),
            },
            daily: Number(settings.daily),
            monthly: Number(settings.monthly),
            chargeAbsent: Boolean(settings.chargeAbsent),
          },
        }));
        setSettingsConfigured(true);
        setSettingsReady(true);
        setSettingsError("");
      } catch (error) {
        if (!active) return;
        setSettingsConfigured(false);
        setSettingsError(error instanceof Error ? error.message : "Unable to load daycare rates.");
        setSettingsReady(true);
      }
    };

    const syncVisits = async () => {
      try {
        const visits = await loadVisits();
        if (!active) return;
        setData((current) => ({ ...current, visits }));
        setVisitsError("");
        setVisitsReady(true);
      } catch (error) {
        if (!active) return;
        setVisitsError(
          error instanceof Error ? error.message : "Unable to load daycare attendance.",
        );
        setVisitsReady(true);
      }
    };

    void syncSettings();
    void syncVisits();
    const refresh = () => {
      void syncVisits();
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("playschool-daycare-updated", refresh);

    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("playschool-daycare-updated", refresh);
    };
  }, []);

  const update = async (fn: (latest: CareData) => CareData): Promise<boolean> => {
    if (hasLocalDemoSession()) {
      const latest = loadCareData();
      const next = fn(latest);
      saveCareData(next);
      setData(next);
      setVisitsError("");
      return true;
    }
    const previous = data.visits;
    try {
      const next = fn({ ...data, visits: previous });
      const previousById = new Map(previous.map((visit) => [visit.id, visit]));
      const nextById = new Map(next.visits.map((visit) => [visit.id, visit]));

      for (const [id] of previousById) {
        if (!nextById.has(id)) {
          const response = await apiFetch(`/api/daycare/attendance/${encodeURIComponent(id)}`, {
            method: "DELETE",
          });
          if (!response.ok) {
            const body = await response.json().catch(() => ({}));
            throw new Error(
              body.message || `Unable to delete daycare attendance (${response.status}).`,
            );
          }
        }
      }

      for (const visit of next.visits) {
        const old = previousById.get(visit.id);
        if (old && JSON.stringify(old) === JSON.stringify(visit)) continue;
        const response = await apiFetch(
          old
            ? `/api/daycare/attendance/${encodeURIComponent(visit.id)}`
            : "/api/daycare/attendance",
          {
            method: old ? "PUT" : "POST",
            body: JSON.stringify(visit),
          },
        );
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            body.message || `Unable to save daycare attendance (${response.status}).`,
          );
        }
      }

      const canonical = await loadVisits();
      setData((current) => ({ ...current, visits: canonical }));
      setVisitsError("");
      window.dispatchEvent(new Event("playschool-daycare-updated"));
      return true;
    } catch (error) {
      setVisitsError(error instanceof Error ? error.message : "Unable to save daycare attendance.");
      try {
        const canonical = await loadVisits();
        setData((current) => ({ ...current, visits: canonical }));
      } catch {
        // Keep the last confirmed server state; never fall back to browser-local records.
      }
      return false;
    }
  };

  const saveSettings = async (settings: CareSettings) => {
    if (hasLocalDemoSession()) {
      const latest = loadCareData();
      const next = { ...latest, settings };
      saveCareData(next);
      setData(next);
      setSettingsConfigured(true);
      setSettingsReady(true);
      setSettingsError("");
      return;
    }
    const response = await apiFetch("/api/daycare/settings", {
      method: "PUT",
      body: JSON.stringify({
        method: settings.method,
        hourly: settings.rates.hourly,
        saturday: settings.rates.saturday,
        holiday: settings.rates.holiday,
        snacks: settings.rates.snacks,
        daily: settings.daily ?? 0,
        monthly: settings.monthly ?? 0,
        chargeAbsent: settings.chargeAbsent ?? false,
      }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok)
      throw new Error(body.message || `Unable to save daycare rates (${response.status}).`);
    setData((current) => ({ ...current, settings }));
    setSettingsConfigured(true);
    setSettingsReady(true);
    setSettingsError("");
    window.dispatchEvent(new Event(settingsEvent));
  };

  return {
    data,
    update,
    settingsReady,
    settingsConfigured,
    settingsError,
    saveSettings,
    visitsReady,
    visitsError,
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
  const p = (k: string) => parts.find((v) => v.type === k)?.value ?? "";
  return `${p("year")}-${p("month")}-${p("day")}T${p("hour")}:${p("minute")}`;
}
export function careTimestamp(local: string) {
  const d = new Date(`${local}:00+05:30`);
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local) ||
    !Number.isFinite(d.getTime()) ||
    localCareTime(d.toISOString()) !== local
  )
    throw new Error("Enter a valid date and time.");
  return d.toISOString();
}
export function careCharge(visit: CareVisit, settings: CareSettings, existing: CareVisit[] = []) {
  const start = Date.parse(visit.checkIn),
    end = Date.parse(visit.checkOut ?? "");
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start)
    throw new Error("Check-out must be after check-in.");
  const rate =
    settings.method === "Hourly"
      ? settings.rates?.hourly
      : settings.method === "Daily"
        ? settings.daily
        : settings.method === "Monthly"
          ? settings.monthly
          : undefined;
  if (!settings.rates || rate === undefined || !Number.isFinite(rate) || rate <= 0)
    throw new Error("Set a valid daycare billing method and rate in Fees → Daycare.");
  if (
    [settings.rates.saturday, settings.rates.holiday, settings.rates.snacks].some(
      (r) => r === undefined,
    )
  )
    throw new Error("Configure the Saturday, holiday and snacks rates in Fees → Daycare.");
  if (Object.values(settings.rates).some((r) => !Number.isFinite(r) || r < 0))
    throw new Error("Daycare rates cannot be negative.");
  const hours = (end - start) / 3600000;
  if (visit.status === "Absent" && !settings.chargeAbsent)
    return { hours: 0, amount: 0, rate, method: settings.method };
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
    settings.method === "Hourly" ? hours * rate + extras : (charged ? 0 : rate) + extras,
  );
  return { hours, amount, rate, method: settings.method };
}

export function reconcileCare(data: CareData): CareData {
  const processed: CareVisit[] = [];

  const ordered = [...data.visits].sort(
    (a, b) => a.checkIn.localeCompare(b.checkIn) || a.id.localeCompare(b.id),
  );

  for (const v of ordered) {
    if (!v.checkOut) {
      processed.push(v);
      continue;
    }

    const start = Date.parse(v.checkIn);
    const end = Date.parse(v.checkOut);

    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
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
              hourly: v.method === "Hourly" ? v.rate : data.settings.rates.hourly,
            },
            daily: v.method === "Daily" ? v.rate : data.settings.daily,
            monthly: v.method === "Monthly" ? v.rate : data.settings.monthly,
          }
        : data.settings);

    const charge = careCharge(v, settings, processed);

    const adjustments = [...(v.adjustments ?? [])];

    if (v.billedAmount !== undefined && v.amount !== undefined && v.amount !== charge.amount) {
      adjustments.push({
        id: `ADJ-${crypto.randomUUID()}`,
        date: new Date().toISOString(),
        amount: charge.amount - v.amount,
      });
    }

    const paid = payments.reduce((n, p) => n + p.amount, 0);

    processed.push({
      ...v,
      ...charge,
      feeId: v.feeId ?? `FEE-${v.id}`,
      payments,
      rateSettings: settings,
      billedAmount: v.billedAmount ?? v.amount ?? charge.amount,
      adjustments,
      billingStatus: paid > 0 ? (paid >= charge.amount ? "Paid" : "Partially Paid") : "Pending",
    });
  }

  return {
    ...data,
    visits: data.visits.map((v) => processed.find((r) => r.id === v.id) ?? v),
  };
}
export function checkInCare(
  data: CareData,
  student: { id: string; name: string },
  now = new Date(),
  type: DayType = "Weekday",
  snacks = false,
): CareData {
  if (!Number.isFinite(now.getTime()) || now.getTime() > Date.now())
    throw new Error("Check-in must be a valid time, not in the future.");
  if (
    data.visits.some(
      (v) =>
        !v.billingDetails && v.studentId === student.id && v.status !== "Absent" && !v.checkOut,
    )
  )
    throw new Error("This child already has an active check-in.");
  if (
    data.visits.some(
      (v) => v.studentId === student.id && v.checkOut && Date.parse(v.checkOut) > now.getTime(),
    )
  )
    throw new Error("Check-in cannot overlap an earlier visit.");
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
  return { ...data, visits: [...data.visits, visit] };
}
export function completeCare(
  data: CareData,
  id: string,
  checkOut = new Date().toISOString(),
): CareData {
  const visit = data.visits.find((v) => v.id === id);
  if (!visit) throw new Error("Attendance record not found.");
  if (visit.checkOut && visit.checkOut !== checkOut)
    throw new Error("This visit is already checked out. Use Correct time.");
  if (Date.parse(checkOut) > Date.now()) throw new Error("Check-out cannot be in the future.");
  return correctCare(data, id, visit.checkIn, checkOut);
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

  const start = Date.parse(checkIn);
  const end = checkOut ? Date.parse(checkOut) : undefined;

  if (!Number.isFinite(start) || start > Date.now()) {
    throw new Error("Enter a valid check-in time, not in the future.");
  }

  if (checkOut) {
    if (!Number.isFinite(end!)) {
      throw new Error("Enter a valid attendance time.");
    }

    if (end! > Date.now()) {
      throw new Error("Enter a valid check-out time, not in the future.");
    }

    if (end! <= start) {
      throw new Error("Check-out must be after check-in.");
    }
  }

  if (v.checkOut && !checkOut) {
    throw new Error("A completed visit needs a check-out time.");
  }

  if (
    data.visits.some(
      (r) =>
        !r.billingDetails &&
        r.id !== id &&
        r.studentId === v.studentId &&
        r.status !== "Absent" &&
        status !== "Absent" &&
        Date.parse(r.checkIn) < (end ?? Infinity) &&
        (r.checkOut ? Date.parse(r.checkOut) : Infinity) > start,
    )
  ) {
    throw new Error("This time overlaps another visit for the child.");
  }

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
    visits: data.visits.map((r) => (r.id === id ? next : r)),
  });
}

export function billCare(data: CareData, id: string, now = new Date()): CareData {
  const v = data.visits.find((r) => r.id === id);
  if (!v || !hasCareCharge(v) || v.amount === undefined)
    throw new Error("Complete valid check-out before billing.");
  if (v.billedAt) return data;
  return {
    ...data,
    visits: data.visits.map((r) =>
      r.id === id
        ? { ...r, billedAt: now.toISOString(), billedAmount: r.billedAmount ?? r.amount }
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
  if (!v || !hasCareCharge(v) || v.amount === undefined)
    throw new Error("Complete valid check-out before recording payment.");
  if (carePayments(v).some((p) => p.id === paymentId)) return data;
  if (!paymentMethods.some((m) => m === method)) throw new Error("Select a valid payment method.");
  const balance = careBalance(v),
    received = amount ?? balance;
  if (!Number.isFinite(received) || received <= 0 || received > balance)
    throw new Error("Enter a payment greater than zero and no more than the outstanding balance.");
  if (!Number.isFinite(now.getTime()) || now.getTime() > Date.now())
    throw new Error("Enter a valid payment date, not in the future.");
  const payments = [
    ...carePayments(v),
    { id: paymentId, amount: received, paidAt: now.toISOString(), method },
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
            billingStatus: received === balance ? "Paid" : "Partially Paid",
          }
        : r,
    ),
  };
}
export function careTotals(visits: CareVisit[], range?: DateRange) {
  const rows = visits.filter((v) => hasCareCharge(v) && (!range || inRange(v.date, range)));
  const collected = visits
    .flatMap(carePayments)
    .filter((p) => !range || inRange(reportToday(new Date(p.paidAt)), range))
    .reduce((n, p) => n + p.amount, 0);
  return {
    charges: rows.reduce((n, v) => n + (v.amount ?? 0), 0),
    pending: rows.reduce((n, v) => n + careBalance(v), 0),
    credit: rows.reduce((n, v) => n + careCredit(v), 0),
    collected,
  };
}
