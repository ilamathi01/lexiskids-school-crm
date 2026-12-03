import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Student } from "@/data/students";
import { StudentsModule } from "@/components/students/Students";
import { StudentForm } from "@/components/students/StudentForm";
import { loadParents } from "@/lib/parent-store";
import { loadStudents, saveStudent } from "@/lib/student-store";

vi.mock("@/lib/student-store", () => ({
  loadStudents: vi.fn(),
  saveStudent: vi.fn(),
}));

vi.mock("@/lib/parent-store", () => ({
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
    fireEvent.change(await screen.findByLabelText("Existing parent (optional)"), {
      target: { value: "7" },
    });
    expect(screen.getByLabelText("Parent name")).toHaveValue("Asha Sharma");
    expect(screen.getByLabelText("Phone")).toHaveAttribute("readonly");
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
    fireEvent.change(screen.getByLabelText("Existing parent (optional)"), {
      target: { value: "7" },
    });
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

  it("saves parent details with the student using one button", async () => {
    vi.mocked(loadParents).mockResolvedValue([]);
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<StudentForm onClose={vi.fn()} onSave={onSave} />);

    fireEvent.change(screen.getByLabelText("Student name"), { target: { value: "Meera" } });
    fireEvent.change(screen.getByLabelText("Parent name"), {
      target: { value: "Kavitha" },
    });
    fireEvent.change(screen.getByLabelText("Phone"), {
      target: { value: "9876543210" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Student" }));
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Meera", parent: "Kavitha", phone: "9876543210" }),
      ),
    );
    expect(screen.queryByRole("button", { name: /Add Parent/i })).not.toBeInTheDocument();
  });

  it("requires a parent name and allows saving if the parent list cannot load", async () => {
    vi.mocked(loadParents).mockRejectedValue(new Error("Unavailable"));
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<StudentForm onClose={vi.fn()} onSave={onSave} />);
    fireEvent.change(screen.getByLabelText("Student name"), { target: { value: "Meera" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Student" }));
    expect(screen.getByText("Enter the parent name.")).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
    expect(await screen.findByText(/Could not load parents/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Parent name"), { target: { value: "Kavitha" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Student" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  });

  it("keeps details on save failure and prevents duplicate submissions", async () => {
    let rejectSave: (error: Error) => void = () => {};
    const onSave = vi.fn(
      () =>
        new Promise<void>((_, reject) => {
          rejectSave = reject;
        }),
    );
    render(<StudentForm onClose={vi.fn()} onSave={onSave} />);
    fireEvent.change(screen.getByLabelText("Student name"), { target: { value: "Meera" } });
    fireEvent.change(screen.getByLabelText("Parent name"), { target: { value: "Kavitha" } });
    const form = screen.getByRole("button", { name: "Save Student" }).closest("form")!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(onSave).toHaveBeenCalledTimes(1);
    rejectSave(new Error("Server unavailable"));
    expect(await screen.findByText("Server unavailable")).toBeInTheDocument();
    expect(screen.getByLabelText("Parent name")).toHaveValue("Kavitha");
  });
});
