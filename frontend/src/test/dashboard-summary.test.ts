import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchModuleSummary } from "@/lib/dashboard-store";
import { appendPayment } from "@/lib/fee-store";
import { saveClassAttendance } from "@/lib/attendance-store";
import { saveExpenses } from "@/lib/expense-store";
import { saveEnquiry } from "@/lib/enquiry-store";
import { saveCareData, emptyCareData } from "@/lib/daycare-store";
import type { Enquiry } from "@/data/enquiries";
import type { Expense } from "@/data/staff";

const student = {
  id: 24,
  studentName: "Riya Sharma",
  className: "Play Group",
  status: "Active",
};

function enquiry(id: string, patch: Partial<Enquiry> = {}): Enquiry {
  return {
    id,
    parent: "Asha",
    child: "Riya",
    dob: "2020-01-01",
    phone: "9876543210",
    whatsapp: "9876543210",
    area: "City",
    interestedClass: "Play Group",
    enquiryDate: "2026-12-01",
    expectedJoining: "2026-12-15",
    source: "Walk-in",
    notes: "",
    nextFollowUp: "2026-12-11",
    followUpDone: false,
    stage: "New Enquiry",
    ...patch,
  };
}

function expense(id: string, amount: number): Expense {
  return {
    id,
    date: "2026-12-10",
    category: "Stationery",
    amount,
    description: `Expense ${id}`,
    vendor: "Shop",
    method: "Cash",
    billName: "",
    notes: "",
  };
}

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
                  totalEnquiries: 2,
                  totalPendingFees: 4000,
                  monthlyFeeCollections: 5000,
                  monthlyExpenses: 500,
                  monthlyBalance: 4500,
                }
              : [student],
        }),
      ),
    );
  });

  it("uses the same saved records shown in the individual modules", async () => {
    const today = "2026-12-11";
    const owner = "test-owner";

    appendPayment(
      owner,
      {
        id: "PAY-1",
        feeId: `${student.id}-playgroup-term-1`,
        studentId: String(student.id),
        studentName: student.studentName,
        feeType: "Term 1",
        amount: 5000,
        date: today,
        method: "Cash",
        discount: 0,
        notes: "",
      },
      "school",
    );
    await saveEnquiry(enquiry("E1"));
    await saveEnquiry(enquiry("E2", { stage: "Admission", followUpDone: true }));
    saveExpenses([expense("X1", 300), expense("X2", 200)]);
    saveClassAttendance(today, "Play Group", [
      {
        date: today,
        studentId: String(student.id),
        studentName: student.studentName,
        className: "Play Group",
        status: "Present",
      },
    ]);
    saveCareData(emptyCareData());

    const summary = await fetchModuleSummary(today, new AbortController().signal, owner);

    expect(summary.finance.feesCollected).toBe(5000);
    expect(summary.finance.pendingFees).toBeGreaterThan(0);
    expect(summary.newEnquiries).toBe(2);
    expect(summary.admissions).toBe(1);
    expect(summary.followUps).toBe(1);
    expect(summary.expenses).toBe(500);
    expect(summary.monthExpenses).toBe(500);
    expect(summary.present).toBe(1);
    expect(summary.daycareCollected).toBe(0);
  });
});
