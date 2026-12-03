import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Student } from "@/data/students";
import { StudentsModule } from "@/components/students/Students";
import { StudentForm } from "@/components/students/StudentForm";
import { loadParents } from "@/lib/parent-store";
import { archiveStudent, deleteStudent, loadStudents, saveStudent } from "@/lib/student-store";
import { toast } from "sonner";

vi.mock("@/lib/student-store", () => ({
  loadStudents: vi.fn(),
  saveStudent: vi.fn(),
  deleteStudent: vi.fn(),
  archiveStudent: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/components/students/StudentDocuments", () => ({ StudentDocuments: () => null }));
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
    vi.mocked(deleteStudent).mockReset();
    vi.mocked(archiveStudent).mockReset();
    vi.mocked(toast.error).mockClear();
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

  it("deletes only after confirmation and preserves the list on cancellation", async () => {
    sessionStorage.setItem("schoolCrmRole", "ADMIN");
    vi.mocked(loadStudents).mockResolvedValue([sampleStudent]);
    vi.mocked(deleteStudent).mockResolvedValue();
    render(<StudentsModule />);
    fireEvent.click(await screen.findByRole("button", { name: /Riya Sharma/ }));
    fireEvent.click(screen.getByRole("button", { name: "Delete Student" }));
    let dialog = screen.getByRole("dialog", { name: "Delete student?" });
    expect(deleteStudent).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByText("Cancel"));
    expect(screen.getByText("Riya Sharma")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete Student" }));
    dialog = screen.getByRole("dialog", { name: "Delete student?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(deleteStudent).toHaveBeenCalledWith("24"));
    await waitFor(() => expect(screen.queryByText("Riya Sharma")).not.toBeInTheDocument());
  });

  it("keeps the profile and displays a deletion error", async () => {
    sessionStorage.setItem("schoolCrmRole", "ADMIN");
    vi.mocked(loadStudents).mockResolvedValue([sampleStudent]);
    vi.mocked(deleteStudent).mockRejectedValue(new Error("Linked records"));
    render(<StudentsModule />);
    fireEvent.click(await screen.findByRole("button", { name: /Riya Sharma/ }));
    fireEvent.click(screen.getByRole("button", { name: "Delete Student" }));
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Delete student?" })).getByRole("button", {
        name: "Delete",
      }),
    );
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Linked records"));
    expect(screen.getByText("Riya Sharma")).toBeInTheDocument();
  });

  it("prevents duplicate deletion submissions", async () => {
    sessionStorage.setItem("schoolCrmRole", "ADMIN");
    vi.mocked(loadStudents).mockResolvedValue([sampleStudent]);
    let finish: () => void = () => {};
    vi.mocked(deleteStudent).mockReturnValue(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    render(<StudentsModule />);
    fireEvent.click(await screen.findByRole("button", { name: /Riya Sharma/ }));
    fireEvent.click(screen.getByRole("button", { name: "Delete Student" }));
    const button = within(screen.getByRole("dialog", { name: "Delete student?" })).getByRole(
      "button",
      { name: "Delete" },
    );
    fireEvent.click(button);
    fireEvent.click(button);
    expect(deleteStudent).toHaveBeenCalledTimes(1);
    finish();
    await waitFor(() => expect(screen.queryByText("Riya Sharma")).not.toBeInTheDocument());
  });

  it("does not offer deletion to non-admin users", async () => {
    sessionStorage.setItem("schoolCrmRole", "OFFICE");
    vi.mocked(loadStudents).mockResolvedValue([sampleStudent]);
    render(<StudentsModule />);
    fireEvent.click(await screen.findByRole("button", { name: /Riya Sharma/ }));
    expect(screen.queryByRole("button", { name: "Delete Student" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mark as Left" })).not.toBeInTheDocument();
    expect(screen.getByText("Only an admin can delete students.")).toBeInTheDocument();
  });

  it("marks a student as Left only after confirmation and retains them in the Left filter", async () => {
    sessionStorage.setItem("schoolCrmRole", "ADMIN");
    vi.mocked(loadStudents).mockResolvedValue([sampleStudent]);
    vi.mocked(archiveStudent).mockResolvedValue({ ...sampleStudent, status: "Left" });
    render(<StudentsModule />);
    fireEvent.click(await screen.findByRole("button", { name: /Riya Sharma/ }));
    fireEvent.click(screen.getByRole("button", { name: "Mark as Left" }));
    const dialog = screen.getByRole("dialog", { name: "Mark student as Left?" });
    expect(archiveStudent).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByText("Cancel"));
    fireEvent.click(screen.getByRole("button", { name: "Mark as Left" }));
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Mark student as Left?" })).getByRole("button", {
        name: "Mark as Left",
      }),
    );
    await waitFor(() => expect(archiveStudent).toHaveBeenCalledWith("24"));
    await waitFor(() => expect(screen.queryByText("Riya Sharma")).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Left" }));
    expect(screen.getByText("Riya Sharma")).toBeInTheDocument();
    expect(deleteStudent).not.toHaveBeenCalled();
  });

  it("keeps the profile unchanged when marking Left fails", async () => {
    sessionStorage.setItem("schoolCrmRole", "ADMIN");
    vi.mocked(loadStudents).mockResolvedValue([sampleStudent]);
    vi.mocked(archiveStudent).mockRejectedValue(new Error("Server unavailable"));
    render(<StudentsModule />);
    fireEvent.click(await screen.findByRole("button", { name: /Riya Sharma/ }));
    fireEvent.click(screen.getByRole("button", { name: "Mark as Left" }));
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Mark student as Left?" })).getByRole("button", {
        name: "Mark as Left",
      }),
    );
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Server unavailable"));
    expect(screen.getByText("Riya Sharma")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mark as Left" })).toBeInTheDocument();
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
