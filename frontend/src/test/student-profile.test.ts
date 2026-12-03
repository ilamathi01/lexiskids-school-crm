import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/api";
import type { Student } from "@/data/students";
import { initialStudents } from "@/data/students";
import {
  loadStudentDocuments,
  mergeStudentProfiles,
  studentDocumentUrl,
  uploadStudentDocument,
  validateStudentFile,
} from "@/lib/student-profile";

vi.mock("@/api", () => ({ apiRequest: vi.fn() }));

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
  beforeEach(() => vi.mocked(apiRequest).mockReset());

  it("uses the backend for upload, listing and owner-authorized URLs", async () => {
    const document = {
      student_id: "7",
      kind: "birth" as const,
      file_name: "birth.pdf",
      file_path: "student-documents/key",
      content_type: "application/pdf",
      file_size: 10,
      uploaded_at: "2026-12-03T00:00:00Z",
    };
    vi.mocked(apiRequest)
      .mockResolvedValueOnce(document)
      .mockResolvedValueOnce([document])
      .mockResolvedValueOnce({ url: "https://example.test/signed" });
    const file = new File(["%PDF-test"], "birth.pdf", { type: "application/pdf" });

    await expect(
      uploadStudentDocument({ ...testStudent, id: "7" }, "birth", file),
    ).resolves.toEqual(document);
    expect(apiRequest).toHaveBeenNthCalledWith(1, "/students/7/documents/birth", {
      method: "POST",
      body: expect.any(FormData),
    });
    await expect(loadStudentDocuments("7")).resolves.toEqual([document]);
    await expect(studentDocumentUrl(document)).resolves.toBe("https://example.test/signed");
    expect(apiRequest).toHaveBeenLastCalledWith("/students/7/documents/birth/url");
  });

  it("allows PDF, JPG, JPEG and PNG individually", () => {
    for (const [name, type] of [
      ["a.pdf", "application/pdf"],
      ["a.jpg", "image/jpeg"],
      ["a.jpeg", "image/jpeg"],
      ["a.png", "image/png"],
    ] as const) {
      expect(validateStudentFile({ name, type, size: 100 })).toBe(type);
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

    const result = mergeStudentProfiles([original], [updated]);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual(updated);
    expect(result[0]?.id).toBe(original.id);
  });

  it("handles an empty initial student collection", () => {
    expect(initialStudents).toEqual([]);

    expect(mergeStudentProfiles(initialStudents, [testStudent])).toEqual([testStudent]);
  });
});
