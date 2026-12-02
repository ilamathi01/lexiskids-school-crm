import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Student } from "@/data/students";
import { StudentsModule } from "@/components/students/Students";
import { StudentForm } from "@/components/students/StudentForm";
import { loadParents } from "@/lib/parent-store";
import { loadStudents, saveStudents } from "@/lib/student-store";

vi.mock("@/lib/student-store", () => ({
  loadStudents: vi.fn(),
  saveStudents: vi.fn(),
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
    vi.mocked(saveStudents).mockReset().mockResolvedValue();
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
});
