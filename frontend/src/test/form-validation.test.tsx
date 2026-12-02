import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdmissionsModule } from "@/components/admissions/Admissions";
import { StudentForm } from "@/components/students/StudentForm";
import { createEnquiry, deleteEnquiry, loadEnquiries, updateEnquiry } from "@/lib/enquiry-store";
import { loadParents } from "@/lib/parent-store";

vi.mock("@/lib/enquiry-store", () => ({
  createEnquiry: vi.fn(),
  deleteEnquiry: vi.fn(),
  loadEnquiries: vi.fn(),
  updateEnquiry: vi.fn(),
}));

vi.mock("@/lib/parent-store", () => ({
  loadParents: vi.fn(),
}));

describe("admission and student form validation", () => {
  beforeEach(() => {
    vi.mocked(createEnquiry).mockReset();
    vi.mocked(deleteEnquiry).mockReset();
    vi.mocked(loadEnquiries).mockReset().mockResolvedValue([]);
    vi.mocked(updateEnquiry).mockReset();
    vi.mocked(loadParents).mockResolvedValue([
      { id: 1, name: "Asha", phone: "", whatsappNumber: "", email: "", address: "" },
    ]);
  });

  afterEach(cleanup);

  it("shows field-level required and phone errors for an enquiry", async () => {
    vi.mocked(createEnquiry).mockImplementation(async (value) => ({ ...value, id: "1" }));
    render(<AdmissionsModule />);
    fireEvent.click(await screen.findByRole("button", { name: "New Enquiry" }));
    fireEvent.click(screen.getByRole("button", { name: "Save Enquiry" }));

    expect(screen.getByLabelText("Parent name *", { exact: false })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("Child name *", { exact: false })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("Phone *", { exact: false })).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    fireEvent.change(screen.getByLabelText("Parent name *", { exact: false }), {
      target: { value: "Asha" },
    });
    fireEvent.change(screen.getByLabelText("Child name *", { exact: false }), {
      target: { value: "Riya" },
    });
    fireEvent.change(screen.getByLabelText("Phone *", { exact: false }), {
      target: { value: "12345" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Enquiry" }));
    expect(screen.getByLabelText("Phone *", { exact: false })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(
      screen.getByText("Enter a valid phone number with 10 to 15 digits."),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Phone *", { exact: false }), {
      target: { value: "+91 98765 43210" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Enquiry" }));
    await waitFor(() => expect(createEnquiry).toHaveBeenCalledTimes(1));
  });

  it("provides accessible field errors on the student form and accepts valid contacts", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<StudentForm onClose={vi.fn()} onSave={onSave} />);

    await screen.findByRole("option", { name: /Asha/ });
    fireEvent.change(screen.getByLabelText("Parent / guardian"), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Student" }));
    const name = screen.getByLabelText("Student name", { exact: false });
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAttribute("aria-describedby", "student-name-error");

    fireEvent.change(name, { target: { value: "Riya Sharma" } });
    fireEvent.change(screen.getByLabelText("Phone", { exact: false }), {
      target: { value: "123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Student" }));
    expect(screen.getByLabelText("Phone", { exact: false })).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    fireEvent.change(screen.getByLabelText("Phone", { exact: false }), {
      target: { value: "9876543210" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Student" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  });
});
