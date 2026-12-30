import { beforeEach, describe, expect, it } from "vitest";

import { appendPayment, demoLedgerOwner } from "@/lib/fee-store";
import { fetchDemoSummary, fetchDemoStudents } from "@/lib/dashboard-store";
import { saveDemoAttendance } from "@/lib/attendance-store";
import { saveExpenses } from "@/lib/expense-store";
import { saveDemoEnquiry } from "@/lib/enquiry-store";
import {
  saveCareData,
  emptyCareData,
  checkInCare,
  completeCare,
  payCare,
} from "@/lib/daycare-store";
import { saveStudents, loadStudents } from "@/lib/student-store";
import type { Enquiry } from "@/data/enquiries";
import type { Expense } from "@/data/staff";

const student = {
  id: "S202601",
  name: "Riya Sharma",
  className: "Play Group" as const,
  gender: "",
  admissionNumber: "",
  dob: "12/03/2021",
  joined: "10/06/2025",
  parent: "Asha",
  phone: "9876543210",
  whatsapp: "9876543210",
  emergency: "",
  status: "Active" as const,
  documents: [],
  activities: [],
  daycare: false,
  notes: "",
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

function expense(id: string, amount: number, date = "2026-12-10"): Expense {
  return {
    id,
    date,
    category: "Stationery",
    amount,
    description: `Expense ${id}`,
    vendor: "Shop",
    method: "Cash",
    billName: "",
    notes: "",
  };
}

describe("demo dashboard summary", () => {
  beforeEach(() => {
    window.localStorage.clear();
    saveStudents([student]);
  });

  it("derives finance figures from the same local stores the modules use", async () => {
    const today = "2026-12-11";

    appendPayment(
      demoLedgerOwner,
      {
        id: "PAY-D1",
        feeId: `${student.id}-playgroup-term-1`,
        studentId: student.id,
        studentName: student.name,
        feeType: "Term 1",
        amount: 5000,
        date: today,
        method: "Cash",
        discount: 0,
        notes: "",
      },
      "school",
    );
    saveDemoEnquiry(enquiry("E1"));
    saveDemoEnquiry(enquiry("E2", { stage: "Admission", followUpDone: true }));
    saveExpenses([expense("X1", 300), expense("X2", 200)]);

    let care = checkInCare(
      emptyCareData(),
      { id: student.id, name: student.name },
      new Date("2026-12-10T03:00:00Z"),
    );
    const visitId = care.visits[0]?.id;
    if (!visitId) throw new Error("Missing care visit");
    care = completeCare(care, visitId, "2026-12-10T05:00:00Z");
    care = payCare(care, visitId, "Cash", new Date("2026-12-10T06:00:00Z"), 100, "RECEIPT-D1");
    saveCareData(care);

    const summary = await fetchDemoSummary(today, new AbortController().signal);
    const finance = summary.finance!;

    expect(finance.feesCollected).toBe(5000);
    expect(finance.pendingFees).toBeGreaterThan(0);
    expect(finance.extraCollected).toBe(0);
    expect(summary.expenses).toBe(500);
    expect(summary.monthExpenses).toBe(500);
    expect(finance.monthNet).toBe(5000 - 500);
    expect(finance.monthIncome).toBe(5100);
    expect(finance.netIncome).toBe(5100 - 500);
    expect(summary.newEnquiries).toBe(2);
    expect(summary.admissions).toBe(1);
    expect(summary.followUps).toBe(1);
    expect(summary.daycareCollected).toBe(100);
    expect(summary.daycarePending).toBe(100);
    await expect(fetchDemoStudents(new AbortController().signal)).resolves.toBe(1);
  });

  it("counts today's present students", async () => {
    const today = "2026-12-11";
    saveDemoAttendance(today, student.className, [
      {
        date: today,
        studentId: student.id,
        studentName: student.name,
        className: student.className,
        status: "Present",
      },
    ]);
    const summary = await fetchDemoSummary(today, new AbortController().signal);
    expect(summary.present).toBe(1);
    expect(loadStudents()).toHaveLength(1);
  });
});
