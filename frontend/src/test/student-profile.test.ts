import { afterEach, describe, expect, it, vi } from "vitest";
import { initialStudents } from "@/data/students";
import {
  archiveStudentProfile,
  saveStudentProfile,
  mergeStudentProfiles,
  validateStudentFile,
} from "@/lib/student-profile";

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("student documents", () => {
  it("allows PDF, JPG, JPEG and PNG individually", () => {
    for (const [name, type] of [
      ["a.pdf", "application/pdf"],
      ["a.jpg", "image/jpeg"],
      ["a.jpeg", "image/jpeg"],
      ["a.png", "image/png"],
    ] as const)
      expect(validateStudentFile({ name, type, size: 100 })).toBe(type);
  });
  it("rejects other file types and disguised types", () => {
    expect(() => validateStudentFile({ name: "a.exe", type: "", size: 100 })).toThrow();
    expect(() => validateStudentFile({ name: "a.png", type: "text/html", size: 100 })).toThrow();
  });
  it("enforces the 10 MB limit and rejects empty files", () => {
    expect(validateStudentFile({ name: "a.pdf", type: "application/pdf", size: 10485760 })).toBe(
      "application/pdf",
    );
    for (const size of [0, 10485761])
      expect(() => validateStudentFile({ name: "a.pdf", type: "application/pdf", size })).toThrow();
  });
  it("keeps existing students and IDs while applying edits", () => {
    const original = initialStudents[0];
    if (!original) throw new Error("Missing test student");
    const updated = { ...original, parent: "Updated guardian" };
    const result = mergeStudentProfiles(initialStudents, [updated]);
    expect(result).toHaveLength(initialStudents.length);
    expect(result.find((s) => s.id === original.id)).toEqual(updated);
    expect(result.slice(1)).toEqual(initialStudents.slice(1));
  });
});

describe("marking a student as Left", () => {
  it("calls the backend archive endpoint and normalizes the response", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 24,
        studentName: "Riya Sharma",
        className: "LKG",
        status: "Left",
        dateOfBirth: "2020-01-01",
        joiningDate: "2024-06-01",
        parentName: "Asha Sharma",
        phone: "9876543210",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    window.localStorage.setItem("lexiskids_jwt", "test-token");

    const saved = await archiveStudentProfile("24");

    expect(fetchMock).toHaveBeenCalledWith("/api/students/24/archive", {
      method: "PATCH",
      headers: expect.any(Headers),
    });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Headers).get("Authorization")).toBe("Bearer test-token");
    expect(saved.status).toBe("Left");
    expect(saved.name).toBe("Riya Sharma");
    expect(saved.dob).toBe("01/01/2020");
  });

  it("surfaces archive failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 403, json: async () => ({}) }),
    );
    await expect(archiveStudentProfile("24")).rejects.toThrow("Request failed (403)");
  });
});

describe("student cloud persistence", () => {
  it("updates the existing database student and returns the server record", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        id: 24,
        parentId: 8,
        studentName: "Riya Sharma",
        className: "LKG",
        status: "Active",
        parentName: "Updated Guardian",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    window.localStorage.setItem("lexiskids_jwt", "test-token");

    const original = initialStudents[0];
    if (!original) throw new Error("Missing test student");
    const saved = await saveStudentProfile({
      ...original,
      id: "24",
      name: "Riya Sharma",
      parent: "Updated Guardian",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/students/24",
      expect.objectContaining({
        method: "PUT",
        headers: expect.any(Headers),
        body: expect.stringContaining('"parentDetails"'),
      }),
    );
    expect(saved.id).toBe("24");
    expect(saved.parentId).toBe(8);
    expect(saved.parent).toBe("Updated Guardian");
  });
});
