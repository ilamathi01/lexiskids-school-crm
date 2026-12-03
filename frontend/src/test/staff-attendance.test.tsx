import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StaffModule } from "@/components/staff/Staff";
import {
  loadStaff,
  loadStaffAttendance,
  normalizeStaff,
  saveStaffAttendance,
} from "@/lib/staff-store";

vi.mock("@/lib/staff-store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/staff-store")>()),
  loadStaff: vi.fn(),
  loadStaffAttendance: vi.fn(),
  saveStaffAttendance: vi.fn(),
}));

describe("staff attendance", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.mocked(loadStaff).mockResolvedValue({
      staff: [normalizeStaff("12", { name: "Rani", phone: "123" })],
      canManage: true,
    });
    vi.mocked(loadStaffAttendance).mockReset().mockResolvedValue({ "12": "Absent" });
    vi.mocked(saveStaffAttendance).mockReset().mockResolvedValue();
  });
  afterEach(cleanup);

  async function openAttendance() {
    render(<StaffModule />);
    await screen.findByText("Rani");
    fireEvent.click(screen.getByRole("button", { name: "Attendance" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Absent" })).toHaveAttribute(
        "aria-pressed",
        "true",
      ),
    );
  }

  it("loads saved marks and saves edited marks for the selected date", async () => {
    await openAttendance();
    fireEvent.click(screen.getByRole("button", { name: "Late" }));
    fireEvent.click(screen.getByRole("button", { name: "Save Staff Attendance" }));
    await waitFor(() =>
      expect(saveStaffAttendance).toHaveBeenCalledWith(
        (screen.getByLabelText("Date") as HTMLInputElement).value,
        { "12": "Late" },
      ),
    );
    expect(await screen.findByText("✓ Staff attendance saved")).toBeInTheDocument();
  });

  it("blocks saving if existing attendance cannot be loaded", async () => {
    vi.mocked(loadStaffAttendance).mockRejectedValue(new Error("Cannot load records"));
    render(<StaffModule />);
    await screen.findByText("Rani");
    fireEvent.click(screen.getByRole("button", { name: "Attendance" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Cannot load records");
    expect(screen.getByRole("button", { name: "Save Staff Attendance" })).toBeDisabled();
    expect(saveStaffAttendance).not.toHaveBeenCalled();
  });

  it("reports save failures without claiming success and warns before discarding changes", async () => {
    vi.mocked(saveStaffAttendance).mockRejectedValue(new Error("Save failed"));
    await openAttendance();
    fireEvent.click(screen.getByRole("button", { name: "Late" }));
    fireEvent.click(screen.getByRole("button", { name: "Save Staff Attendance" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Save failed");
    expect(screen.queryByText("✓ Staff attendance saved")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-01-01" } });
    const dialog = screen.getByRole("dialog", { name: "Discard unsaved attendance?" });
    fireEvent.click(within(dialog).getByText("Cancel"));
    expect(screen.getByRole("button", { name: "Late" })).toHaveAttribute("aria-pressed", "true");
  });

  it("confirms before discarding attendance when changing staff tabs", async () => {
    await openAttendance();
    fireEvent.click(screen.getByRole("button", { name: "Late" }));
    fireEvent.click(screen.getByRole("button", { name: "Profiles" }));
    const dialog = screen.getByRole("dialog", { name: "Discard unsaved attendance?" });
    fireEvent.click(within(dialog).getByText("Cancel"));
    expect(screen.getByRole("button", { name: "Late" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Profiles" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByText("Discard"));
    expect(screen.queryByRole("button", { name: "Late" })).not.toBeInTheDocument();
  });
});
