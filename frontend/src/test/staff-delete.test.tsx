import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StaffModule } from "@/components/staff/Staff";
import { deleteStaff, loadStaff, normalizeStaff } from "@/lib/staff-store";
import { toast } from "sonner";

vi.mock("@/lib/staff-store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/staff-store")>()),
  loadStaff: vi.fn(),
  deleteStaff: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe("staff deletion", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.mocked(loadStaff).mockResolvedValue({
      staff: [normalizeStaff("12", { name: "Rani", phone: "9876543210" })],
      canManage: true,
    });
    vi.mocked(deleteStaff).mockReset();
    vi.mocked(toast.error).mockClear();
  });

  afterEach(cleanup);

  async function openConfirmation() {
    fireEvent.click(await screen.findByRole("button", { name: /Rani/ }));
    fireEvent.click(screen.getByRole("button", { name: "Delete Staff" }));
    return screen.getByRole("dialog", { name: "Delete staff?" });
  }

  it("deletes only after confirmation and removes the profile", async () => {
    vi.mocked(deleteStaff).mockResolvedValue();
    render(<StaffModule />);
    const dialog = await openConfirmation();
    expect(deleteStaff).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(deleteStaff).toHaveBeenCalledWith("12"));
    await waitFor(() => expect(screen.queryByText("Rani")).not.toBeInTheDocument());
  });

  it("keeps the profile when deletion fails", async () => {
    vi.mocked(deleteStaff).mockRejectedValue(new Error("Linked salary records"));
    render(<StaffModule />);
    const dialog = await openConfirmation();
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Linked salary records"));
    expect(screen.getByRole("dialog", { name: "Rani" })).toBeInTheDocument();
  });

  it("allows deletion from the edit screen", async () => {
    vi.mocked(deleteStaff).mockResolvedValue();
    render(<StaffModule />);
    fireEvent.click(await screen.findByRole("button", { name: /Rani/ }));
    fireEvent.click(screen.getByRole("button", { name: "Edit Profile" }));
    const edit = screen.getByRole("dialog", { name: "Edit · Rani" });
    fireEvent.click(within(edit).getByRole("button", { name: "Delete Staff" }));
    const confirmation = screen.getByRole("dialog", { name: "Delete staff?" });
    fireEvent.click(within(confirmation).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(deleteStaff).toHaveBeenCalledWith("12"));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Edit · Rani" })).toBeNull());
  });

  it("does not offer deletion for a new staff draft", async () => {
    render(<StaffModule />);
    await screen.findByRole("button", { name: /Rani/ });
    fireEvent.click(screen.getByRole("button", { name: "+ Add Staff" }));
    expect(
      within(screen.getByRole("dialog", { name: "Add Staff" })).queryByRole("button", {
        name: "Delete Staff",
      }),
    ).toBeNull();
  });
});
