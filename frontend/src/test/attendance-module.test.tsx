import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AttendanceModule } from "@/components/attendance/Attendance";
import { loadAttendance, saveClassAttendance } from "@/lib/attendance-store";
import { loadStudents } from "@/lib/student-store";

vi.mock("@/lib/attendance-store", () => ({
  loadAttendance: vi.fn(),
  saveClassAttendance: vi.fn(),
}));
vi.mock("@/lib/student-store", () => ({ loadStudents: vi.fn() }));

describe("student attendance", () => {
  beforeEach(() => {
    vi.mocked(loadStudents).mockResolvedValue([
      {
        id: "24",
        name: "Riya",
        className: "LKG",
        dob: "",
        joined: "",
        parent: "",
        phone: "",
        whatsapp: "",
        emergency: "",
        status: "Active",
        documents: [],
        activities: [],
        daycare: false,
      },
    ]);
    vi.mocked(loadAttendance).mockReset().mockResolvedValue([]);
    vi.mocked(saveClassAttendance).mockReset().mockResolvedValue();
  });
  afterEach(cleanup);

  async function openClass() {
    render(<AttendanceModule />);
    fireEvent.click(await screen.findByRole("button", { name: /LKG 1 students/ }));
  }

  it("blocks saving when saved attendance cannot be loaded and allows retry", async () => {
    vi.mocked(loadAttendance).mockRejectedValueOnce(new Error("Load failed")).mockResolvedValue([]);
    await openClass();
    expect(await screen.findByRole("alert")).toHaveTextContent("Load failed");
    expect(screen.getByRole("button", { name: "Save attendance" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Save attendance" })).toBeEnabled(),
    );
  });

  it("warns before discarding unsaved changes when changing date", async () => {
    await openClass();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Save attendance" })).toBeEnabled(),
    );
    fireEvent.change(screen.getByLabelText("Riya attendance"), { target: { value: "Absent" } });
    fireEvent.change(screen.getByLabelText("Attendance date"), { target: { value: "2026-01-01" } });
    const dialog = screen.getByRole("dialog", { name: "Discard unsaved attendance?" });
    fireEvent.click(within(dialog).getByText("Cancel"));
    expect(screen.getByLabelText("Riya attendance")).toHaveValue("Absent");
    expect(saveClassAttendance).not.toHaveBeenCalled();
  });
});
