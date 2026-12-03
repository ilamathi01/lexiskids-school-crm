import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Student } from "@/data/students";
import { StudentsModule } from "@/components/students/Students";
import { StudentForm } from "@/components/students/StudentForm";
import { createParent, loadParents } from "@/lib/parent-store";
import { loadStudents, saveStudent } from "@/lib/student-store";

vi.mock("@/lib/student-store", () => ({
  loadStudents: vi.fn(),
  saveStudent: vi.fn(),
}));

vi.mock("@/lib/parent-store", () => ({
  createParent: vi.fn(),
  loadParents: vi.fn(),
}));

const sampleStudent: Student = {
  id: "24",
  name: "Riya Sharma",
  className: "LKG",
  dob: "2020-01-01",
  joined: "2024-06-01",
  parent: "Asha Sharma",
  phone: "9876543210",
  whatsapp: "9876543210",
  emergency: "9876543210",
  status: "Active",
  documents: [],
  activities: [],
  daycare: false,
  parentId: 7,
};

describe("Students module", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.mocked(loadStudents).mockReset();
    vi.mocked(saveStudent).mockReset().mockResolvedValue(sampleStudent);
    vi.mocked(createParent).mockReset();
    vi.mocked(loadParents)
      .mockReset()
      .mockResolvedValue([
        {
          id: 7,
          name: "Asha Sharma",
          phone: "9876543210",
          email: "",
          address: "",
          whatsappNumber: "9876543210",
        },
      ]);
  });

  afterEach(() => {
    cleanup();
  });

  it("renders students returned by the configured data provider", async () => {
    vi.mocked(loadStudents).mockResolvedValue([sampleStudent]);

    render(<StudentsModule />);

    expect(await screen.findByText("Riya Sharma")).toBeInTheDocument();
  });

  it("shows a load error instead of falling back to local student data", async () => {
    vi.mocked(loadStudents).mockRejectedValue(new Error("API unavailable"));

    render(<StudentsModule />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load students from the server.",
    );
    expect(screen.queryByText("Riya Sharma")).not.toBeInTheDocument();
  });

  it("saves the selected parent ID with the student", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<StudentForm onClose={vi.fn()} onSave={onSave} />);

    fireEvent.change(screen.getByLabelText("Student name"), {
      target: { value: "Meera" },
    });
    fireEvent.change(await screen.findByLabelText("Parent / guardian"), {
      target: { value: "7" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Student" }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Meera",
          parent: "Asha Sharma",
          parentId: 7,
        }),
      );
    });
  });

  it("creates only the new student and uses the ID returned by the server", async () => {
    vi.mocked(loadStudents).mockResolvedValue([{ ...sampleStudent, parentId: undefined }]);
    vi.mocked(saveStudent).mockResolvedValue({ ...sampleStudent, id: "25", name: "Meera" });
    render(<StudentsModule />);

    await screen.findByText("Riya Sharma");
    fireEvent.click(screen.getByRole("button", { name: "+ Add Student" }));
    fireEvent.change(screen.getByLabelText("Student name"), { target: { value: "Meera" } });
    await screen.findByRole("option", { name: /Asha Sharma/ });
    fireEvent.change(screen.getByLabelText("Parent / guardian"), { target: { value: "7" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Student" }));

    await waitFor(() =>
      expect(saveStudent).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Meera", parentId: 7 }),
        true,
      ),
    );
    expect(await screen.findByText("Student profile")).toBeInTheDocument();
    expect(screen.getByText(/ID 25/)).toBeInTheDocument();
  });

  it("adds and selects a parent when no parents exist", async () => {
    vi.mocked(loadParents).mockResolvedValue([]);
    vi.mocked(createParent).mockResolvedValue({
      id: 8,
      name: "Kavitha",
      phone: "9876543210",
      whatsappNumber: "9876543210",
      email: "",
      address: "",
    });
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<StudentForm onClose={vi.fn()} onSave={onSave} />);

    await screen.findByText(/No parents found/);
    fireEvent.change(screen.getByLabelText("Student name"), { target: { value: "Meera" } });
    fireEvent.click(screen.getByRole("button", { name: "+ Add Parent / Guardian" }));
    fireEvent.change(screen.getByLabelText("New parent / guardian name"), {
      target: { value: "Kavitha" },
    });
    fireEvent.change(screen.getByLabelText("New parent phone"), {
      target: { value: "9876543210" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add Parent" }));
    await waitFor(() => expect(screen.getByLabelText("Parent / guardian")).toHaveValue("8"));
    fireEvent.click(screen.getByRole("button", { name: "Save Student" }));
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Meera", parentId: 8, parent: "Kavitha" }),
      ),
    );
  });

  it("shows a parent creation error and keeps the entered details", async () => {
    vi.mocked(loadParents).mockResolvedValue([]);
    vi.mocked(createParent).mockRejectedValue(new Error("Server unavailable"));
    render(<StudentForm onClose={vi.fn()} onSave={vi.fn()} />);

    await screen.findByText(/No parents found/);
    fireEvent.click(screen.getByRole("button", { name: "+ Add Parent / Guardian" }));
    fireEvent.change(screen.getByLabelText("New parent / guardian name"), {
      target: { value: "Kavitha" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add Parent" }));
    expect(await screen.findByText("Server unavailable")).toBeInTheDocument();
    expect(screen.getByLabelText("New parent / guardian name")).toHaveValue("Kavitha");
  });
});
