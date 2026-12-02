import { describe, expect, it } from "vitest";
import { buildMessage, followUpStatus, stages, type Enquiry } from "@/data/enquiries";

describe("enquiry CRM helpers", () => {
  it("includes every application stage", () => {
    expect(stages).toEqual([
      "New Enquiry",
      "Contacted",
      "Visit",
      "Trial",
      "Follow-up",
      "Admission",
      "Lost",
    ]);
  });

  it("classifies overdue follow-ups", () => {
    const enquiry = {
      nextFollowUp: "2000-01-01",
      followUpDone: false,
    } as Enquiry;
    expect(followUpStatus(enquiry)).toBe("Overdue");
  });

  it("builds a visit confirmation message", () => {
    const message = buildMessage("Visit confirmation", {
      parent: "Priya",
      child: "Aanya",
      date: "2026-12-10",
      extra: "11 AM",
    });
    expect(message).toContain("Priya");
    expect(message).toContain("11 AM");
  });
});
