import { describe, expect, it } from "vitest";
import { expenseCategories } from "@/data/staff";

describe("expense configuration", () => {
  it("contains the required expense categories", () => {
    expect(expenseCategories).toContain("Salary");
    expect(expenseCategories).toContain("Rent");
    expect(expenseCategories).toContain("EB");
    expect(expenseCategories).toContain("Miscellaneous");
  });
});
