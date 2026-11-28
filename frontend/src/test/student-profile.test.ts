
import { describe, expect, it } from "vitest";
import type { Student } from "@/data/students";
import { initialStudents } from "@/data/students";
import {
  mergeStudentProfiles,
  validateStudentFile,
} from "@/lib/student-profile";

const testStudent: Student = {
  id: "test-student-001",
  name: "Test Student",
  className: "LKG",
  dob: "2020-01-01",
  joined: "2024-06-01",
  parent: "Test Parent",
  phone: "9876543210",
  whatsapp: "9876543210",
  emergency: "9876543210",
  status: "Active",
  documents: [],
  activities: [],
  daycare: false,
};

describe("student documents", () => {
  it("allows PDF, JPG, JPEG and PNG individually", () => {
    for (const [name, type] of [
      ["a.pdf", "application/pdf"],
      ["a.jpg", "image/jpeg"],
      ["a.jpeg", "image/jpeg"],
      ["a.png", "image/png"],
    ] as const) {
      expect(
        validateStudentFile({ name, type, size: 100 }),
      ).toBe(type);
    }
  });

  it("rejects other file types and disguised types", () => {
    expect(() =>
      validateStudentFile({
        name: "a.exe",
        type: "",
        size: 100,
      }),
    ).toThrow();

    expect(() =>
      validateStudentFile({
        name: "a.png",
        type: "text/html",
        size: 100,
      }),
    ).toThrow();
  });

  it("enforces the 10 MB limit and rejects empty files", () => {
    expect(
      validateStudentFile({
        name: "a.pdf",
        type: "application/pdf",
        size: 10485760,
      }),
    ).toBe("application/pdf");

    for (const size of [0, 10485761]) {
      expect(() =>
        validateStudentFile({
          name: "a.pdf",
          type: "application/pdf",
          size,
        }),
      ).toThrow();
    }
  });

  it("keeps existing students and IDs while applying edits", () => {
    const original = testStudent;

    const updated = {
      ...original,
      parent: "Updated guardian",
    };

    const result = mergeStudentProfiles(
      [original],
      [updated],
    );

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual(updated);
    expect(result[0].id).toBe(original.id);
  });

  it("handles an empty initial student collection", () => {
    expect(initialStudents).toEqual([]);

    expect(
      mergeStudentProfiles(initialStudents, [testStudent]),
    ).toEqual([testStudent]);
  });
});
