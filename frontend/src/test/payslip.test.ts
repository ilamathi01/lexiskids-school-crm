import { describe, expect, it } from "vitest";
import { payslipTotals } from "@/lib/staff-store";

describe("payslip totals", () => {
  it("gross = basic + allowances + bonus; net = gross - deductions", () => {
    const t = payslipTotals({
      basic: 22000,
      allowances: 1500,
      bonus: 500,
      attendanceDeduction: 846,
      leaveDeduction: 200,
      otherDeduction: 100,
      advance: 2000,
    });
    expect(t.gross).toBe(24000);
    expect(t.totalDeductions).toBe(3146);
    expect(t.net).toBe(20854);
  });
});
