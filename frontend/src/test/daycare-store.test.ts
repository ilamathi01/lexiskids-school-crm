import { beforeEach, describe, expect, it } from "vitest";
import {
  billCare,
  careCharge,
  careTotals,
  checkInCare,
  completeCare,
  correctCare,
  emptyCareData,
  loadCareData,
  payCare,
  saveCareData,
  type CareVisit,
} from "@/lib/daycare-store";

const student = { id: "S1001", name: "Aarav Kumar" };
const start = new Date("2025-10-01T03:00:00Z"),
  end = "2025-10-01T05:30:00Z";

function completed() {
  const d = checkInCare(emptyCareData(), student, start);
  const v = d.visits[0];
  if (!v) throw new Error("Missing visit");
  return completeCare(d, v.id, end);
}

function first(d: ReturnType<typeof emptyCareData>) {
  const v = d.visits[0];
  if (!v) throw new Error("Missing visit");
  return v;
}

beforeEach(() => localStorage.clear());

describe("daycare billing rules", () => {
  it("prevents duplicate active check-ins", () => {
    const d = checkInCare(emptyCareData(), student, start);
    expect(() => checkInCare(d, student, start)).toThrow("active check-in");
  });

  it("does not charge before a valid checkout", () => {
    const d = checkInCare(emptyCareData(), student, start);
    expect(first(d).amount).toBeUndefined();
    expect(() => completeCare(d, first(d).id, start.toISOString())).toThrow(
      "after check-in",
    );
  });

  it("charges actual 2.5 hours at existing hourly rate 100 and never auto-pays", () => {
    expect(first(completed())).toMatchObject({
      hours: 2.5,
      rate: 100,
      amount: 250,
      billingStatus: "Pending",
    });
  });

  it("reuses existing Saturday and snacks supplements", () => {
    const d = checkInCare(
      emptyCareData(),
      student,
      start,
      "Saturday",
      true,
    );
    expect(first(completeCare(d, first(d).id, end)).amount).toBe(500);
  });

  it("requires an explicitly configured daily rate", () => {
    const d = checkInCare(emptyCareData(), student, start);
    d.settings.method = "Daily";
    expect(() => completeCare(d, first(d).id, end)).toThrow("rate");
  });

  it("charges daily attendance once even with multiple completed visits", () => {
    let d = emptyCareData();
    d.settings = { ...d.settings, method: "Daily", daily: 600 };
    d = checkInCare(d, student, start);
    d = completeCare(d, first(d).id, end);
    d = checkInCare(d, student, new Date("2025-10-01T06:00:00Z"));
    const second = d.visits[1];
    if (!second) throw new Error("Missing second visit");
    d = completeCare(d, second.id, "2025-10-01T07:00:00Z");
    expect(d.visits.map((v) => v.amount)).toEqual([600, 0]);
    d = correctCare(d, first(d).id, "2025-10-01T02:00:00Z", end);
    expect(careTotals(d.visits).charges).toBe(600);
  });

  it("repeated saves preserve one fee and payments reject excess collection", () => {
    const d = completed(),
      id = first(d).id;
    expect(completeCare(d, id, end)).toEqual(d);
    const b = billCare(d, id);
    expect(billCare(b, id)).toEqual(b);
    const paid = payCare(b, id, "Cash");
    expect(() => payCare(paid, id, "Cash")).toThrow("outstanding balance");
    expect(paid.visits).toHaveLength(1);
  });

  it("rejects overlapping time corrections", () => {
    let d = completed();
    d = checkInCare(d, student, new Date("2025-10-01T06:00:00Z"));
    expect(() =>
      correctCare(d, first(d).id, start.toISOString(), "2025-10-01T06:30:00Z"),
    ).toThrow("overlaps");
  });

  it("corrects billed attendance without duplicating its fee", () => {
    const done = completed();
    const corrected = correctCare(
      billCare(done, first(done).id),
      first(done).id,
      start.toISOString(),
      "2025-10-01T06:00:00Z",
    );
    expect(corrected.visits).toHaveLength(1);
    expect(first(corrected).feeId).toBe(first(done).feeId);
    expect(first(corrected).amount).toBe(300);
  });

  it("restores attendance and billing/payment snapshots", () => {
    const d = completed();
    const paid = payCare(billCare(d, first(d).id), first(d).id, "Cash");
    saveCareData(paid);
    expect(loadCareData()).toEqual(paid);
  });

  it("collections use payment date while pending charges use care date", () => {
    const d = completed(),
      id = first(d).id;
    expect(careTotals(d.visits)).toMatchObject({ collected: 0, pending: 250 });
    const paid = payCare(
      billCare(d, id),
      id,
      "Cash",
      new Date("2025-11-02T06:00:00Z"),
    );
    expect(
      careTotals(paid.visits, { start: "2025-10-01", end: "2025-11-01" }),
    ).toMatchObject({ charges: 250, collected: 0, pending: 0 });
    expect(
      careTotals(paid.visits, { start: "2025-11-01", end: "2025-12-01" })
        .collected,
    ).toBe(250);
  });

  it("rejects missing method and invalid hourly rates", () => {
    const v: CareVisit = first(completed());
    expect(() =>
      careCharge(v, {
        ...emptyCareData().settings,
        rates: { ...emptyCareData().settings.rates, hourly: 0 },
      }),
    ).toThrow("rate");
  });
});
