import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CommunicationModule } from "@/components/communication/Communication";
import { loadEnquiries } from "@/lib/enquiry-store";
import { loadStudents } from "@/lib/student-store";

vi.mock("@/lib/enquiry-store", () => ({ loadEnquiries: vi.fn() }));
vi.mock("@/lib/student-store", () => ({ loadStudents: vi.fn() }));

describe("Communication module", () => {
  beforeEach(() => {
    vi.mocked(loadStudents).mockReset();
    vi.mocked(loadEnquiries).mockReset();
  });

  afterEach(cleanup);

  it("uses backend students and enquiries as message recipients", async () => {
    vi.mocked(loadStudents).mockResolvedValue([
      {
        id: "12",
        name: "Riya Sharma",
        className: "LKG",
        parent: "Asha Sharma",
        phone: "9876543210",
        whatsapp: "9876543210",
        status: "Active",
      } as never,
    ]);
    vi.mocked(loadEnquiries).mockResolvedValue([
      { id: "34", parent: "Nina Rao", child: "Arjun", phone: "9876543211", whatsapp: "" } as never,
    ]);

    render(<CommunicationModule />);

    expect(
      await screen.findByRole("option", { name: /Asha Sharma · Riya Sharma \(LKG\)/ }),
    ).toBeVisible();
    expect(screen.getByRole("option", { name: /Nina Rao · Arjun \(enquiry\)/ })).toBeVisible();
  });

  it("shows failed requests and retries without hiding successful recipients", async () => {
    vi.mocked(loadStudents).mockResolvedValue([
      {
        id: "12",
        name: "Riya Sharma",
        className: "LKG",
        parent: "Asha Sharma",
        phone: "9876543210",
        whatsapp: "9876543210",
        status: "Active",
      } as never,
    ]);
    vi.mocked(loadEnquiries)
      .mockRejectedValueOnce(new Error("Enquiry service unavailable"))
      .mockResolvedValueOnce([]);

    render(<CommunicationModule />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Enquiry service unavailable");
    expect(screen.getByRole("option", { name: /Asha Sharma/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("option", { name: /Asha Sharma/ })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(loadEnquiries).toHaveBeenCalledTimes(2);
  });
});
