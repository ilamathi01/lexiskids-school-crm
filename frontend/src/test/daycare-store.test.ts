import { beforeEach, describe, expect, it } from "vitest";
import { billCare, careCharge, careTotals, carePayments, checkInCare, completeCare, correctCare, emptyCareData, loadCareData, payCare, reconcileCare, saveCareData, type CareVisit } from "@/lib/daycare-store";

const student = { id: "S1001", name: "Aarav Kumar" };
const start = new Date("2025-10-01T03:00:00Z"), end = "2025-10-01T05:30:00Z";
function completed() { const d = checkInCare(emptyCareData(), student, start); const v = d.visits[0]; if (!v) throw new Error("Missing visit"); return completeCare(d, v.id, end); }
function first(d: ReturnType<typeof emptyCareData>) { const v = d.visits[0]; if (!v) throw new Error("Missing visit"); return v; }
beforeEach(() => localStorage.clear());
describe("daycare billing rules", () => {
  it("prevents duplicate active check-ins", () => { const d = checkInCare(emptyCareData(), student, start); expect(() => checkInCare(d, student, start)).toThrow("active check-in"); });
  it("does not charge before a valid checkout", () => { const d = checkInCare(emptyCareData(), student, start); expect(first(d).amount).toBeUndefined(); expect(() => completeCare(d, first(d).id, start.toISOString())).toThrow("after check-in"); });
  it("charges actual 2.5 hours at existing hourly rate 100 and never auto-pays", () => { expect(first(completed())).toMatchObject({ hours: 2.5, rate: 100, amount: 250, billingStatus: "Pending" }); });
  it("reuses existing Saturday and snacks supplements", () => { const d = checkInCare(emptyCareData(), student, start, "Saturday", true); expect(first(completeCare(d, first(d).id, end)).amount).toBe(500); });
  it("requires an explicitly configured daily rate", () => { const d = checkInCare(emptyCareData(), student, start); d.settings.method = "Daily"; expect(() => completeCare(d, first(d).id, end)).toThrow("rate"); });
  it("charges daily attendance once even with multiple completed visits", () => {
    let d = emptyCareData(); d.settings = { ...d.settings, method: "Daily", daily: 600 };
    d = checkInCare(d, student, start); d = completeCare(d, first(d).id, end);
    d = checkInCare(d, student, new Date("2025-10-01T06:00:00Z")); const second = d.visits[1]; if (!second) throw new Error("Missing second visit");
    d = completeCare(d, second.id, "2025-10-01T07:00:00Z");
    expect(d.visits.map((v) => v.amount)).toEqual([600, 0]);
    d = correctCare(d, first(d).id, "2025-10-01T02:00:00Z", end);
    expect(careTotals(d.visits).charges).toBe(600);
  });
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