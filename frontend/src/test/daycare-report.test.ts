import { describe, expect, it } from "vitest";
import { daycareMonthlyReport } from "@/lib/daycare-report";
import type { CareVisit } from "@/lib/daycare-store";

const visit = (overrides: Partial<CareVisit> = {}): CareVisit => ({
  id: "CARE-1",
  studentId: "S1",
  studentName: "Daycare child",
  date: "2026-10-19",
  checkIn: "2026-10-19T03:00:00Z",
  checkOut: "2026-10-19T05:30:00Z",
  status: "Present",
  type: "Weekday",
  snacks: false,
  amount: 250,
  billingStatus: "Pending",
  ...overrides,
});

describe("Separate daycare monthly report", () => {
  it("filters the exact month and year using only daycare visits", () => {
    const rows = [
      visit(),
      visit({ id: "OTHER-MONTH", date: "2026-11-01" }),
      visit({ id: "OTHER-YEAR", date: "2025-10-19" }),
    ];
    expect(daycareMonthlyReport(rows, 2026, 9).rows.map((v) => v.id)).toEqual(["CARE-1"]);
    expect(daycareMonthlyReport(rows, 2025, 9).rows.map((v) => v.id)).toEqual(["OTHER-YEAR"]);
    expect(daycareMonthlyReport(rows, 2026, 10).rows.map((v) => v.id)).toEqual(["OTHER-MONTH"]);
  });
  it("totals student hours and separates completed, in-progress and absent sessions", () => {
    const report = daycareMonthlyReport(
      [
        visit(),
        visit({ id: "ACTIVE", checkOut: undefined, amount: 0 }),
        visit({ id: "ABSENT", status: "Absent", amount: 0 }),
      ],
      2026,
      9,
    );
    expect(report).toMatchObject({
      completed: 1,
      inProgress: 1,
      absent: 1,
      hours: 2.5,
      amount: 250,
    });
    expect(report.students).toEqual([
      {
        studentId: "S1",
        name: "Daycare child",
        days: 1,
        completed: 1,
        inProgress: 1,
        absent: 1,
        hours: 2.5,
        amount: 250,
      },
    ]);
  });
  it("uses linked monthly amounts once without duplicating adjustments or counting receipts as fees", () => {
    const rows = [
      visit({
        amount: 3000,
        method: "Monthly",
        adjustments: [{ id: "ADJ", date: "2026-10-19", amount: 500 }],
        payments: [{ id: "PAY", amount: 1000, paidAt: "2026-11-01T03:00:00Z", method: "Cash" }],
      }),
      visit({ id: "SECOND", amount: 0, method: "Monthly" }),
    ];
    const before = JSON.stringify(rows);
    expect(daycareMonthlyReport(rows, 2026, 9).amount).toBe(3000);
    expect(JSON.stringify(rows)).toBe(before);
  });
  it("keeps policy-charged absences in fees but not daycare hours", () => {
    expect(daycareMonthlyReport([visit({ status: "Absent", amount: 200 })], 2026, 9)).toMatchObject(
      { completed: 0, inProgress: 0, absent: 1, hours: 0, amount: 200 },
    );
  });
  it("does not invent hours or final charges for incomplete sessions", () => {
    expect(
      daycareMonthlyReport([visit({ checkOut: undefined, amount: 250 })], 2026, 9),
    ).toMatchObject({ hours: 0, completed: 0, inProgress: 1, amount: 0 });
    expect(daycareMonthlyReport([], 2027, 1)).toMatchObject({
      rows: [],
      students: [],
      amount: 0,
      hours: 0,
    });
  });
});
