import { describe, expect, it } from "vitest";
import { initialStudents } from "@/data/students";
import { mergeStudentProfiles, validateStudentFile } from "@/lib/student-profile";

describe("student documents", () => {
  it("allows PDF, JPG, JPEG and PNG individually", () => {
    for (const [name, type] of [["a.pdf", "application/pdf"], ["a.jpg", "image/jpeg"], ["a.jpeg", "image/jpeg"], ["a.png", "image/png"]] as const) expect(validateStudentFile({ name, type, size: 100 })).toBe(type);
  });
  it("rejects other file types and disguised types", () => {
    expect(() => validateStudentFile({ name: "a.exe", type: "", size: 100 })).toThrow();
    expect(() => validateStudentFile({ name: "a.png", type: "text/html", size: 100 })).toThrow();
  });
  it("enforces the 10 MB limit and rejects empty files", () => {
    expect(validateStudentFile({ name: "a.pdf", type: "application/pdf", size: 10485760 })).toBe("application/pdf");
    for (const size of [0, 10485761]) expect(() => validateStudentFile({ name: "a.pdf", type: "application/pdf", size })).toThrow();
  });
  it("keeps existing students and IDs while applying edits", () => {
    const sampleStudents = initialStudents.length > 0 ? initialStudents : [
      {
        id: "S1001",
        name: "Test Student",
        className: "Play Group" as const,
        dob: "01/01/2022",
        joined: "01/06/2026",
        parent: "Test Parent",
        phone: "+91 9876543210",
        whatsapp: "+91 9876543210",
        emergency: "+91 9876543211",
        status: "Active" as const,
        documents: [],
        activities: [],
        daycare: false,
      },
    ];
    const original = sampleStudents[0];
    if (!original) throw new Error("Missing test student");
    const updated = { ...original, parent: "Updated guardian" };
    const result = mergeStudentProfiles(sampleStudents, [updated]);
    expect(result).toHaveLength(sampleStudents.length);
    expect(result.find((s) => s.id === original.id)).toEqual(updated);
    expect(result.slice(1)).toEqual(sampleStudents.slice(1));
  });
});