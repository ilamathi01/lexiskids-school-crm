import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/api";
import { archiveStudent, saveStudent } from "@/lib/student-store";
import type { Student } from "@/data/students";

vi.mock("@/api", () => ({ apiRequest: vi.fn() }));

const student: Student = {
  id: "draft",
  name: "Meera",
  className: "LKG",
  dob: "01/02/2020",
  joined: "03/06/2024",
  parent: "Asha",
  phone: "",
  whatsapp: "",
  emergency: "",
  status: "Active",
  documents: [],
  activities: [],
  daycare: false,
  parentId: 7,
};

describe("student saving", () => {
  beforeEach(() => vi.mocked(apiRequest).mockReset());

  it("marks a student as Left using the status-only endpoint", async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      id: 25,
      studentName: "Meera",
      className: "LKG",
      status: "Left",
      parentId: 7,
    });
    const saved = await archiveStudent("25");
    expect(saved.status).toBe("Left");
    expect(apiRequest).toHaveBeenCalledWith(
      "/students/25/archive",
      expect.objectContaining({ method: "PATCH" }),
    );
    expect(vi.mocked(apiRequest).mock.calls[0]![1]?.body).toBeUndefined();
  });

  it("creates one student with ISO dates and returns the persisted ID", async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      id: 25,
      studentName: "Meera",
      className: "LKG",
      dateOfBirth: "2020-02-01",
      joiningDate: "2024-06-03",
      status: "Active",
      parentId: 7,
    });

    const saved = await saveStudent(student, true);

    expect(saved.id).toBe("25");
    expect(apiRequest).toHaveBeenCalledTimes(1);
    expect(apiRequest).toHaveBeenCalledWith(
      "/students",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining('"dateOfBirth":"2020-02-01"'),
      }),
    );
    const options = vi.mocked(apiRequest).mock.calls[0]![1];
    expect(JSON.parse(String(options?.body))).toMatchObject({
      joiningDate: "2024-06-03",
      parentId: 7,
    });
  });

  it("updates only the selected student and sends empty dates as null", async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      id: 25,
      studentName: "Meera",
      className: "LKG",
      dateOfBirth: null,
      joiningDate: null,
      status: "Active",
      parentId: 7,
    });
    const saved = await saveStudent({ ...student, id: "25", dob: "", joined: "—" }, false);

    expect(saved.dob).toBe("");
    expect(apiRequest).toHaveBeenCalledTimes(1);
    const [path, options] = vi.mocked(apiRequest).mock.calls[0]!;
    expect(path).toBe("/students/25");
    expect(options?.method).toBe("PUT");
    expect(JSON.parse(String(options?.body))).toMatchObject({
      dateOfBirth: null,
      joiningDate: null,
    });
  });

  it("sends parent details in the same create request and maps them from the response", async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      id: 25,
      studentName: "Meera",
      className: "LKG",
      status: "Active",
      parentId: 9,
      parentName: "Asha",
      phone: "9876543210",
      parentEmail: "a@example.com",
      parentAddress: "Main Street",
    });
    const saved = await saveStudent(
      {
        ...student,
        parentId: undefined,
        phone: "9876543210",
        email: "a@example.com",
        address: "Main Street",
      },
      true,
    );
    const body = JSON.parse(String(vi.mocked(apiRequest).mock.calls[0]![1]?.body));
    expect(body.parentId).toBeUndefined();
    expect(body.parentDetails).toMatchObject({
      name: "Asha",
      phone: "9876543210",
      email: "a@example.com",
      address: "Main Street",
    });
    expect(saved).toMatchObject({ parentId: 9, email: "a@example.com", address: "Main Street" });
    expect(apiRequest).toHaveBeenCalledTimes(1);
  });

  it("does not create parent details when updating a student", async () => {
    await expect(saveStudent({ ...student, parentId: undefined }, false)).rejects.toThrow(
      "select an existing parent",
    );
    expect(apiRequest).not.toHaveBeenCalled();
  });

  it("persists profile fields through creation and updates", async () => {
    const fields = {
      gender: "Girl",
      admissionNumber: "ADM-123",
      guardianRelationship: "Mother",
      notes: "Notes",
    };
    vi.mocked(apiRequest).mockResolvedValue({
      id: 25,
      studentName: "Meera",
      className: "LKG",
      status: "Active",
      parentId: 7,
      emergencyContactName: "Emergency person",
      ...fields,
    });
    const created = await saveStudent({ ...student, ...fields }, true);
    expect(created).toMatchObject(fields);
    expect(JSON.parse(String(vi.mocked(apiRequest).mock.calls[0]![1]?.body))).toMatchObject(fields);
    await saveStudent({ ...created, notes: "" }, false);
    expect(JSON.parse(String(vi.mocked(apiRequest).mock.calls[1]![1]?.body))).toMatchObject({
      ...fields,
      notes: "",
      emergencyContactName: "Emergency person",
    });
  });
});
