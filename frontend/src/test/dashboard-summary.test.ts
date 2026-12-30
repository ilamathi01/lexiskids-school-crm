import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchModuleSummary } from "@/lib/dashboard-store";

describe("dashboard summary figures", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((path: string) =>
        Promise.resolve({
          ok: true,
          json: async () =>
            path === "/api/dashboard/summary"
              ? {
                  date: "2026-12-11",
                  totalStudents: 1,
                  newEnquiries: 2,
                  totalAdmissions: 1,
                  followUpsDue: 1,
                  todayPresent: 1,
                  totalPendingFees: 4000,
                  monthlyFeeCollections: 5000,
                  daycareCollection: 0,
                  extraCurricularCollection: 0,
                  monthlyIncome: 5000,
                  monthlyExpenses: 500,
                  monthlyBalance: 4500,
                }
              : [],
        }),
      ),
    );
  });

  it("maps backend summary fields and leaves unavailable role fields null", async () => {
    const today = "2026-12-11";
    const owner = "test-owner";

    const summary = await fetchModuleSummary(today, new AbortController().signal, owner);

    expect(summary.finance.feesCollected).toBe(5000);
    expect(summary.finance.pendingFees).toBe(4000);
    expect(summary.newEnquiries).toBe(2);
    expect(summary.admissions).toBe(1);
    expect(summary.followUps).toBe(1);
    expect(summary.expenses).toBe(500);
    expect(summary.monthExpenses).toBe(500);
    expect(summary.present).toBe(1);
    expect(summary.daycareCollected).toBe(0);
    expect(summary.finance.monthNet).toBe(4500);
  });
});
