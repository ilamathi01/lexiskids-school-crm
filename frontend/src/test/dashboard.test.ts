import { describe, expect, it } from "vitest";

import { formatDashboardMoney } from "@/routes/_authenticated/index";

describe("dashboard financial summary", () => {
  it("formats rupee totals for the dashboard", () => {
    expect(formatDashboardMoney(143600)).toBe("₹1,43,600");
    expect(formatDashboardMoney(42500)).toBe("₹42,500");
  });

  it("uses an explicit placeholder for unavailable amounts", () => {
    expect(formatDashboardMoney()).toBe("—");
  });
});
