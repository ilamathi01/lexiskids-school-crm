import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/api";
import { addStaff, deleteStaff, loadStaff, newStaff, saveStaff } from "@/lib/staff-store";

vi.mock("@/api", () => ({
  apiRequest: vi.fn(),
}));

const request = vi.mocked(apiRequest);

describe("backend staff store", () => {
  beforeEach(() => {
    request.mockReset();
  });

  it("loads real staff records from the authenticated backend", async () => {
    request.mockResolvedValue([
      {
        id: 12,
        staffCode: "LK-012",
        name: "Rani",
        email: "rani@example.com",
        phone: "9876543210",
        role: "TEACHER",
        designation: "Lead Teacher",
        department: "Teaching",
        address: "Chennai",
        emergencyContact: "9876500000",
        dateOfBirth: "1990-04-12",
        joinDate: "2020-06-01",
        employmentType: "FULL_TIME",
        monthlySalary: 28000,
        active: 1,
      },
    ] as never);

    const result = await loadStaff();

    expect(request).toHaveBeenCalledWith("/staff");
    expect(result.canManage).toBe(true);
    expect(result.staff).toHaveLength(1);
    expect(result.staff[0]).toMatchObject({
      id: "12",
      employeeId: "LK-012",
      name: "Rani",
      role: "Lead Teacher",
      basic: 28000,
      status: "Active",
    });
  });

  it("propagates backend errors instead of substituting local records", async () => {
    request.mockRejectedValue(new Error("Service unavailable"));

    await expect(loadStaff()).rejects.toThrow("Service unavailable");
  });

  it("creates and updates records through the backend contract", async () => {
    const draft = newStaff([]);
    draft.name = "Rani";
    draft.employeeId = "LK-012";
    draft.phone = "9876543210";
    draft.role = "Teacher";
    draft.basic = 28000;

    request.mockResolvedValueOnce({
      id: 12,
      staffCode: "LK-012",
      name: "Rani",
      phone: "9876543210",
      designation: "Teacher",
      monthlySalary: 28000,
      active: 1,
    } as never);
    const created = await addStaff(draft);

    expect(request).toHaveBeenLastCalledWith(
      "/staff",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining('"staffCode":"LK-012"'),
      }),
    );
    expect(created.id).toBe("12");

    request.mockResolvedValueOnce({
      id: 12,
      staffCode: "LK-012",
      name: "Rani Updated",
      phone: "9876543210",
      designation: "Teacher",
      monthlySalary: 30000,
      active: 1,
    } as never);
    const updated = await saveStaff({ ...created, name: "Rani Updated", basic: 30000 });

    expect(request).toHaveBeenLastCalledWith(
      "/staff/12",
      expect.objectContaining({ method: "PUT" }),
    );
    expect(updated.basic).toBe(30000);
  });

  it("deletes a persisted staff record and propagates errors", async () => {
    request.mockResolvedValueOnce(undefined as never);
    await deleteStaff("12");
    expect(request).toHaveBeenCalledWith("/staff/12", { method: "DELETE" });

    request.mockRejectedValueOnce(new Error("Staff has linked records"));
    await expect(deleteStaff("12")).rejects.toThrow("Staff has linked records");
    await expect(deleteStaff("T12")).rejects.toThrow("invalid ID");
  });
});
