import { beforeEach, describe, expect, it } from "vitest";

import { canAccessModule } from "@/lib/role-permissions";

describe("role-based module access", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("allows Office users to open Students but keeps Staff restricted to Admin", () => {
    window.sessionStorage.setItem("schoolCrmRole", "OFFICE");

    expect(canAccessModule("students")).toBe(true);
    expect(canAccessModule("staff")).toBe(false);
  });

  it("keeps Staff available to Admin and unavailable to Teacher", () => {
    window.sessionStorage.setItem("schoolCrmRole", "ADMIN");
    expect(canAccessModule("staff")).toBe(true);

    window.sessionStorage.setItem("schoolCrmRole", "TEACHER");
    expect(canAccessModule("students")).toBe(true);
    expect(canAccessModule("staff")).toBe(false);
  });
});
