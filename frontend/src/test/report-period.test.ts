import { describe, expect, it } from "vitest";
import {
  inRange,
  moveDay,
  periodRange,
  reportToday,
  validDate,
  type ReportPeriod,
} from "@/lib/report-period";
import { aggregateReports, reportSeries, reportSources, type ReportSources } from "@/data/reports";

const period = (year: number, month = 0): ReportPeriod => ({
  mode: "month",
  year,
  month,
  date: `${year}-01-01`,
});
const empty: ReportSources = {
  students: [],
  enquiries: [],
  expenses: [],
  daycare: [],
  activities: [],
};
describe("Report calendar periods", () => {
  it("uses India time for today", () =>
    expect(reportToday(new Date("2026-10-13T20:00:00Z"))).toBe("2026-10-14"));
  it("validates dates and moves across leap and year boundaries", () => {
    expect(validDate("2025-02-29")).toBe(false);
    expect(validDate("2024-02-29")).toBe(true);
    expect(moveDay("2024-02-28", 1)).toBe("2024-02-29");
    expect(moveDay("2026-12-31", 1)).toBe("2027-01-01");
    expect(moveDay("2026-01-01", -1)).toBe("2025-12-31");
  });
  it("uses inclusive start and exclusive end", () => {
    const range = periodRange(period(2026, 8));
    expect(range).toEqual({ start: "2026-09-01", end: "2026-10-01" });
    expect(inRange("2026-09-30", range)).toBe(true);
    expect(inRange("2026-10-01", range)).toBe(false);
    expect(reportSeries(period(2024, 1), empty)).toHaveLength(29);
    expect(reportSeries(period(2025, 1), empty)).toHaveLength(28);
    expect(reportSeries(period(2026, 3), empty)).toHaveLength(30);
    expect(reportSeries(period(2026, 0), empty)).toHaveLength(31);
  });
});
describe("Report aggregation", () => {
  it.each([
    [2025, 0],
    [2026, 4],
    [2026, 8],
    [2027, 11],
  ])("filters requested month %i/%i against exact dated source records", (year, month) => {
    const selection = period(year, month);
    const report = aggregateReports(selection, reportSources);
    expect(report.expenseTotal).toBe(
      reportSources.expenses
        .filter((row) => inRange(row.date, periodRange(selection)))
        .reduce((total, row) => total + row.amount, 0),
    );
    expect(report.daycareTotal).toBe(0);
    expect(report.activityTotal).toBe(
      month === 8 && year === 2026
        ? reportSources.activities
            .filter((row) => row.month === "Sep 2026")
            .reduce((total, row) => total + row.amount, 0)
        : 0,
    );
  });
  it("never reuses cumulative fees or dashboard attendance", () => {
    const report = aggregateReports(period(2026), reportSources);
    expect(report).not.toHaveProperty("feeCollected");
    expect(report).not.toHaveProperty("attendance");
  });
  it("shows zero for empty supported sources", () => {
    const report = aggregateReports(period(2027, 11), empty);
    expect(report.expenseTotal).toBe(0);
    expect(report.activityTotal).toBe(0);
    expect(report.daycareTotal).toBe(0);
  });
  it("separates exact days without guessing activity payment days", () => {
    const row = reportSources.expenses[0];
    if (!row) throw new Error("Existing expense fixture missing");
    const data = { ...empty, expenses: [row] };
    const selection = { ...period(2026), mode: "day" as const, date: row.date };
    expect(aggregateReports(selection, data).expenseTotal).toBe(row.amount);
    expect(aggregateReports({ ...selection, date: moveDay(row.date, -1) }, data).expenseTotal).toBe(
      0,
    );
    expect(aggregateReports(selection, reportSources).activityTotal).toBeNull();
  });
  it.each([2025, 2026, 2027])("includes all twelve months and correct totals for %i", (year) => {
    const selection = { ...period(year), mode: "year" as const };
    const series = reportSeries(selection, reportSources);
    const total = aggregateReports(selection, reportSources);
    expect(series).toHaveLength(12);
    expect(series[0]?.label).toBe("January");
    expect(series[11]?.label).toBe("December");
    expect(series.reduce((sum, row) => sum + row.expenseTotal, 0)).toBe(total.expenseTotal);
    expect(series.reduce((sum, row) => sum + row.daycareTotal, 0)).toBe(total.daycareTotal);
    expect(series.reduce((sum, row) => sum + (row.activityTotal ?? 0), 0)).toBe(
      total.activityTotal,
    );
    expect(series.reduce((sum, row) => sum + row.admissions.length, 0)).toBe(
      total.admissions.length,
    );
  });
});
