import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/api";
import { getExpenseBillUrl, uploadExpenseBill } from "@/lib/expense-attachments";

vi.mock("@/api", () => ({ apiRequest: vi.fn() }));

describe("expense attachments", () => {
  beforeEach(() => vi.mocked(apiRequest).mockReset());

  it("uploads and obtains an authorized URL through the backend", async () => {
    vi.mocked(apiRequest).mockResolvedValueOnce({ id: "file-id" }).mockResolvedValueOnce({
      url: "signed-url",
    });
    const file = new File(["%PDF-test"], "bill.pdf", { type: "application/pdf" });
    await expect(uploadExpenseBill(file)).resolves.toBe("file-id");
    expect(apiRequest).toHaveBeenNthCalledWith(1, "/expenses/attachments", {
      method: "POST",
      body: expect.any(FormData),
    });
    await expect(getExpenseBillUrl("file-id")).resolves.toBe("signed-url");
    expect(apiRequest).toHaveBeenLastCalledWith("/expenses/attachments/file-id/url");
  });
});
