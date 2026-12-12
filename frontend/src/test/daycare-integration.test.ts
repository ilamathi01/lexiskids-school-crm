import { describe, expect, it } from "vitest";
import { aggregateReports, reportSeries, reportSources } from "@/data/reports";
import {
  checkInCare,
  completeCare,
  correctCare,
  emptyCareData,
  payCare,
  saveCareData,
  loadCareData,
} from "@/lib/daycare-store";

describe("attendance fee payment report consistency", () => {
  it("updates the same fee and reports received payments once after refresh", () => {
    let d = checkInCare(
      emptyCareData(),
      { id: "S1001", name: "Aarav Kumar" },
      new Date("2026-10-19T03:00:00Z"),
    );
    const id = d.visits[0]?.id;
    if (!id) throw new Error("Missing attendance");
    d = completeCare(d, id, "2026-10-19T05:30:00Z");
    d = correctCare(d, id, "2026-10-19T03:00:00Z", "2026-10-19T06:00:00Z");
    d = payCare(d, id, "Cash", new Date("2026-10-20T03:00:00Z"), 100, "RECEIPT-1");
    saveCareData(d);
    const restored = loadCareData();
    expect(restored.visits).toHaveLength(1);
    expect(restored.visits[0]?.feeId).toBe(`FEE-${id}`);
    const sources = { ...reportSources, careVisits: restored.visits };
    const period = { mode: "month" as const, date: "2026-10-20", year: 2026, month: 9 };
    expect(aggregateReports(period, sources).care).toMatchObject({
      charges: 300,
      collected: 100,
      pending: 200,
    });
    expect(
      aggregateReports({ ...period, mode: "day", date: "2026-10-19" }, sources).care,
    ).toMatchObject({ charges: 300, collected: 0 });
    expect(
      aggregateReports({ ...period, mode: "day", date: "2026-10-20" }, sources).care.collected,
    ).toBe(100);
    expect(reportSeries(period, sources).reduce((n, point) => n + point.care.collected, 0)).toBe(
      100,
    );
  });
});
