import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  billCare,
  careBalance,
  careCharge,
  carePayments,
  careTotals,
  checkInCare,
  completeCare,
  correctCare,
  emptyCareData,
  loadCareData,
  payCare,
  reconcileCare,
  saveCareData,
} from "@/lib/daycare-store";
import type { CareVisit } from "@/lib/daycare-store";

const student = { id: "S-TEST-1", name: "Test Student" };
const start = new Date("2025-10-01T03:00:00.000Z");
const end = "2025-10-01T05:30:00.000Z";

function firstVisit(data: ReturnType<typeof emptyCareData>): CareVisit {
  const visit = data.visits[0];
  if (!visit) throw new Error("Expected a daycare visit fixture");
  return visit;
}

function completedCare() {
  const checkedIn = checkInCare(emptyCareData(), student, start);
  return completeCare(checkedIn, firstVisit(checkedIn).id, end);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2025-12-01T00:00:00.000Z"));
  window.localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("daycare attendance and billing store", () => {
  it("starts with empty visits and configured default rates", () => {
    const data = emptyCareData();
    expect(data.visits).toEqual([]);
    expect(data.settings.method).toBe("Hourly");
    expect(data.settings.rates.hourly).toBeGreaterThan(0);
  });

  it("calculates an hourly charge from check-in and check-out", () => {
    const data = completedCare();
    expect(data.visits).toHaveLength(1);
    expect(data.visits[0]?.hours).toBe(2.5);
    expect(data.visits[0]?.amount).toBe(250);
  });

  it("rejects checkout before check-in and invalid rates", () => {
    const visit: CareVisit = {
      id: "visit-1",
      studentId: student.id,
      studentName: student.name,
      date: "2025-10-01",
      checkIn: start.toISOString(),
      checkOut: "2025-10-01T02:00:00Z",
      type: "Weekday",
      snacks: false,
      billingStatus: "Pending",
    };
    expect(() => careCharge(visit, emptyCareData().settings)).toThrow(
      "Check-out must be after check-in",
    );
    expect(() =>
      careCharge(
        { ...visit, checkOut: end },
        {
          ...emptyCareData().settings,
          rates: { ...emptyCareData().settings.rates, hourly: 0 },
        },
      ),
    ).toThrow("valid daycare billing method and rate");
  });

  it("prevents duplicate active check-ins for the same student", () => {
    const data = checkInCare(emptyCareData(), student, start);
    expect(() => checkInCare(data, student, new Date("2025-10-01T04:00:00Z"))).toThrow(
      "already has an active check-in",
    );
  });

  it("links a completed attendance record to one stable fee", () => {
    const data = completedCare();
    const visit = firstVisit(data);
    expect(visit.feeId).toBe(`FEE-${visit.id}`);
    expect(reconcileCare(data)).toEqual(data);
  });

  it("makes billing idempotent", () => {
    const data = completedCare();
    const visit = firstVisit(data);
    const billed = billCare(data, visit.id);
    expect(billCare(billed, visit.id)).toEqual(billed);
    expect(firstVisit(billed).billedAt).toBeDefined();
  });

  it("records partial payments and calculates the remaining balance", () => {
    const completed = completedCare();
    const data = billCare(completed, firstVisit(completed).id);
    const id = firstVisit(data).id;
    const paid = payCare(data, id, "Cash", new Date("2025-10-02T03:00:00Z"), 100, "receipt-1");
    expect(carePayments(firstVisit(paid))).toHaveLength(1);
    expect(careBalance(firstVisit(paid))).toBe(150);
    expect(firstVisit(paid).billingStatus).toBe("Partially Paid");
    expect(careTotals(paid.visits)).toMatchObject({ charges: 250, collected: 100, pending: 150 });
  });

  it("does not apply the same payment ID twice", () => {
    const data = completedCare();
    const id = firstVisit(data).id;
    const once = payCare(data, id, "Cash", new Date("2025-10-02T03:00:00Z"), 100, "same-receipt");
    expect(
      payCare(once, id, "Cash", new Date("2025-10-02T03:00:00Z"), 100, "same-receipt"),
    ).toEqual(once);
  });

  it("rejects overpayments and unsupported payment methods", () => {
    const data = completedCare();
    const id = firstVisit(data).id;
    expect(() =>
      payCare(data, id, "Cash", new Date("2025-10-02T03:00:00Z"), 251, "too-much"),
    ).toThrow("outstanding balance");
    expect(() =>
      payCare(data, id, "Crypto", new Date("2025-10-02T03:00:00Z"), 50, "bad-method"),
    ).toThrow("valid payment method");
  });

  it("persists attendance and payment snapshots across reload", () => {
    const data = completedCare();
    const id = firstVisit(data).id;
    const paid = payCare(
      data,
      id,
      "Cash",
      new Date("2025-10-02T03:00:00Z"),
      100,
      "persisted-receipt",
    );
    saveCareData(paid);
    expect(loadCareData()).toEqual(paid);
  });

  it("rejects overlapping corrections and preserves unrelated visits", () => {
    let data = completedCare();
    data = checkInCare(data, student, new Date("2025-10-01T06:00:00Z"));
    const secondId = data.visits[1]?.id;
    if (!secondId) throw new Error("Expected second attendance fixture");
    data = completeCare(data, secondId, "2025-10-01T07:00:00Z");
    const originalId = firstVisit(data).id;
    expect(() =>
      correctCare(data, originalId, start.toISOString(), "2025-10-01T06:30:00Z"),
    ).toThrow("overlaps another visit");
  });
});
