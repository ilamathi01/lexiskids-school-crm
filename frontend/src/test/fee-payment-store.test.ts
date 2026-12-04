import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/api";
import { loadFeePayments } from "@/lib/fee-payment-store";

vi.mock("@/api", () => ({
  apiRequest: vi.fn(),
}));

const mockedApiRequest = vi.mocked(apiRequest);

const validPayment = {
  id: 1,
  amount: 1500,
  paymentDate: "2026-12-03T12:00:00",
  paymentMethod: "UPI",
  studentId: 10,
  feeStructureId: 20,
};

describe("fee payment store", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads and maps valid payment records", async () => {
    mockedApiRequest.mockResolvedValue([validPayment]);

    await expect(loadFeePayments()).resolves.toEqual([
      {
        id: "1",
        amount: 1500,
        paymentDate: "2026-12-03T12:00:00",
        paymentMethod: "UPI",
        studentId: "10",
        feeStructureId: "20",
      },
    ]);

    expect(mockedApiRequest).toHaveBeenCalledWith("/fee-payments");
  });

  it("returns an empty array when no payments exist", async () => {
    mockedApiRequest.mockResolvedValue([]);

    await expect(loadFeePayments()).resolves.toEqual([]);
  });

  it.each([0, -10, "0", "-10", "", "abc", null, undefined, Infinity])(
    "rejects invalid payment amount: %s",
    async (amount) => {
      mockedApiRequest.mockResolvedValue([{ ...validPayment, amount }]);

      await expect(loadFeePayments()).rejects.toThrow("Invalid fee payment amount.");
    },
  );

  it.each(["invalid-date", "", null, undefined])(
    "rejects invalid payment date: %s",
    async (paymentDate) => {
      mockedApiRequest.mockResolvedValue([{ ...validPayment, paymentDate }]);

      await expect(loadFeePayments()).rejects.toThrow("Invalid fee payment date.");
    },
  );

  it.each([0, -1, "0", "-1", "abc", null, undefined])(
    "rejects invalid payment IDs: %s",
    async (id) => {
      mockedApiRequest.mockResolvedValue([{ ...validPayment, id }]);

      await expect(loadFeePayments()).rejects.toThrow("Invalid fee payment ID.");
    },
  );

  it("normalizes whitespace around numeric IDs", async () => {
    mockedApiRequest.mockResolvedValue([
      { ...validPayment, id: " 1 ", studentId: " 10 ", feeStructureId: " 20 " },
    ]);

    await expect(loadFeePayments()).resolves.toMatchObject([
      { id: "1", studentId: "10", feeStructureId: "20" },
    ]);
  });
  it("rejects missing payment methods", async () => {
    mockedApiRequest.mockResolvedValue([{ ...validPayment, paymentMethod: " " }]);

    await expect(loadFeePayments()).rejects.toThrow("Invalid fee payment method.");
  });

  it("rejects a non-array API response", async () => {
    mockedApiRequest.mockResolvedValue({ data: [validPayment] });

    await expect(loadFeePayments()).rejects.toThrow("Invalid fee payment response from server.");
  });

  it("rejects malformed records", async () => {
    mockedApiRequest.mockResolvedValue([null]);

    await expect(loadFeePayments()).rejects.toThrow("Invalid fee payment record.");
  });
});
