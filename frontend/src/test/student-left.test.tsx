import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import type { Student } from "@/data/students";
import { StudentsModule } from "@/components/students/Students";
import { hasSessionRole } from "@/lib/session";
import { archiveStudentProfile } from "@/lib/student-profile";
import { toast } from "sonner";

vi.mock("@/lib/student-profile", () => ({
  loadStudentProfiles: vi.fn(),
  saveStudentProfile: vi.fn(),
  deleteStudentProfile: vi.fn(),
  archiveStudentProfile: vi.fn(),
}));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));
vi.mock("@/components/students/StudentDocuments", () => ({ StudentDocuments: () => null }));

const sampleStudent: Student = {
  id: "24",
  name: "Riya Sharma",
  className: "LKG",
  dob: "01/01/2020",
  joined: "01/06/2024",
  parent: "Asha Sharma",
  phone: "9876543210",
  whatsapp: "9876543210",
  emergency: "9876543210",
  status: "Active",
  documents: [],
  activities: [],
  daycare: false,
};

function tokenWithRole(role: string) {
  const payload = btoa(JSON.stringify({ sub: "admin", roles: [role], login_type: "NORMAL" }));
  return `header.${payload}.signature`;
}

function renderModule() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <StudentsModule />
    </QueryClientProvider>,
  );
}

describe("session role helper", () => {
  afterEach(() => window.localStorage.clear());
  it("reads the roles claim from the JWT", () => {
    expect(hasSessionRole("ADMIN")).toBe(false);
    window.localStorage.setItem("lexiskids_jwt", tokenWithRole("ADMIN"));
    expect(hasSessionRole("ADMIN")).toBe(true);
    expect(hasSessionRole("OFFICE")).toBe(false);
  });
});

describe("Mark as Left action", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.mocked(loadStudentProfilesForTest).mockReset().mockResolvedValue([sampleStudent]);
    vi.mocked(archiveStudentProfile)
      .mockReset()
      .mockResolvedValue({
        ...sampleStudent,
        status: "Left",
      });
    vi.mocked(toast.success).mockClear();
    vi.mocked(toast.info).mockClear();
  });
  afterEach(cleanup);

  it("offers the action to admins and archives only after confirmation", async () => {
    window.localStorage.setItem("lexiskids_jwt", tokenWithRole("ADMIN"));
    renderModule();
    fireEvent.click(await screen.findByRole("button", { name: /Riya Sharma/ }));
    fireEvent.click(screen.getByRole("button", { name: "Mark as Left" }));

    const dialog = await screen.findByRole("dialog", { name: "Mark student as Left?" });
    expect(archiveStudentProfile).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Mark as Left" }));

    await waitFor(() => expect(archiveStudentProfile).toHaveBeenCalledWith("24"));
    await waitFor(() => expect(screen.getByText("Riya Sharma")).toBeInTheDocument());
    expect(toast.success).toHaveBeenCalledWith("Student marked as Left. Records have been kept.");

    // The filter switches to Left, so the archived student stays visible
    // with a Left pill and is gone from the Active view.
    expect(screen.getByText("Left", { selector: "span" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Active" }));
    expect(screen.queryByText("Riya Sharma")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Left" }));
    expect(screen.getByText("Riya Sharma")).toBeInTheDocument();
  });

  it("does not offer the action to a teacher", async () => {
    window.localStorage.setItem("lexiskids_jwt", tokenWithRole("TEACHER"));
    renderModule();
    fireEvent.click(await screen.findByRole("button", { name: /Riya Sharma/ }));
    expect(screen.queryByRole("button", { name: "Mark as Left" })).not.toBeInTheDocument();
  });
});

// Alias keeps the mock reference typed to the module the component imports.
import { loadStudentProfiles as loadStudentProfilesForTest } from "@/lib/student-profile";
