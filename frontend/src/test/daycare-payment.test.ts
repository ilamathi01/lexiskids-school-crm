import { describe, expect, it } from "vitest";
import {
  addDaycarePayment,
  calculateDaycareAmount,
  validateDaycareSettings,
  type DaycarePaymentDetails,
} from "@/lib/daycare-payment";
import {
  careTotals,
  checkInCare,
  emptyCareData,
  reconcileCare,
  saveCareData,
  loadCareData,
} from "@/lib/daycare-store";
import { daycareMonthlyReport } from "@/lib/daycare-report";

// Daycare billing method, saved rates and automatic amount calculation rules.
const settings = { ...emptyCareData().settings, daily: 600, monthly: 5000 };
const details: DaycarePaymentDetails = {
  method: "Hourly",
  date: "2026-10-01",
  month: "2026-10",
  quantity: 2.5,
  type: "Weekday",
  snacks: false,
  absent: false,
};
const student = { id: "S1001", name: "Aarav Kumar" };
const now = new Date("2026-10-20T03:00:00Z");
describe("daycare rates and add payment", () => {
  it("calculates hours times the saved hourly rate", () => {
    expect(calculateDaycareAmount(settings, details).amount).toBe(250);
  });
  it("uses the saved Saturday rate instead of the normal hourly rate", () => {
    expect(calculateDaycareAmount(settings, { ...details, type: "Saturday" }).amount).toBe(500);
  });
  it("uses the saved Holiday rate", () => {
    expect(calculateDaycareAmount(settings, { ...details, type: "Holiday" }).amount).toBe(750);
  });
  it("adds snacks to hourly bills", () => {
    expect(calculateDaycareAmount(settings, { ...details, snacks: true }).amount).toBe(300);
  });
  it("calculates days times daily rate plus snacks per day", () => {
    expect(
      calculateDaycareAmount(settings, { ...details, method: "Daily", quantity: 3, snacks: true })
        .amount,
    ).toBe(1950);
  });
  it("does not charge absent attendance unless the saved policy enables it", () => {
    expect(
      calculateDaycareAmount(settings, { ...details, method: "Daily", quantity: 2, absent: true })
        .amount,
    ).toBe(0);
  });
  it("charges absent daily attendance when explicitly enabled, without snacks", () => {
    expect(
      calculateDaycareAmount(
        { ...settings, chargeAbsent: true },
        { ...details, method: "Daily", quantity: 2, absent: true, snacks: true },
      ).amount,
    ).toBe(1200);
  });
  it("uses the saved monthly package once plus optional snacks", () => {
    expect(
      calculateDaycareAmount(settings, { ...details, method: "Monthly", snacks: true }).amount,
    ).toBe(5050);
  });
  it("rejects missing selected rates and fractional day counts", () => {
    expect(() =>
      calculateDaycareAmount(emptyCareData().settings, { ...details, method: "Monthly" }),
    ).toThrow("Save a valid rate");
    expect(() => calculateDaycareAmount(settings, { ...details, method: "Daily" })).toThrow(
      "whole number",
    );
  });
  it("validates committed settings and preserves them across refresh", () => {
    validateDaycareSettings(settings);
    saveCareData({ settings, visits: [] });
    expect(loadCareData().settings).toEqual(settings);
    expect(() => validateDaycareSettings({ ...settings, daily: -1 })).toThrow("negative");
  });
  it("stores partial receipt once and includes the same balance in financial totals", () => {
    const data = addDaycarePayment(
      { settings, visits: [] },
      student,
      details,
      100,
      "Cash",
      "BILL-1",
      now,
    );
    expect(careTotals(data.visits)).toMatchObject({ charges: 250, collected: 100, pending: 150 });
    expect(data.visits[0]?.billingStatus).toBe("Partially Paid");
    expect(addDaycarePayment(data, student, details, 100, "Cash", "BILL-1", now)).toEqual(data);
    expect(reconcileCare(data)).toEqual(data);
    saveCareData(data);
    expect(loadCareData()).toEqual(data);
    expect(daycareMonthlyReport(data.visits, 2026, 9).rows).toHaveLength(0);
    expect(checkInCare(data, student, new Date("2026-10-21T03:00:00Z")).visits).toHaveLength(2);
  });
  it("rejects overpayments and duplicate bills for an already billed period", () => {
    expect(() =>
      addDaycarePayment({ settings, visits: [] }, student, details, 251, "Cash", "BILL-X", now),
    ).toThrow("outstanding");
    const data = addDaycarePayment(
      { settings, visits: [] },
      student,
      details,
      100,
      "Cash",
      "BILL-1",
      now,
    );
    expect(() => addDaycarePayment(data, student, details, 100, "Cash", "BILL-2", now)).toThrow(
      "already exists",
    );
  });
});
