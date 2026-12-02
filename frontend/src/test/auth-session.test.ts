import { beforeEach, describe, expect, it } from "vitest";
import {
  clearAuthenticationSession,
  hasRegisteredSession,
  startRegisteredSession,
} from "@/lib/auth-session";

describe("registered authentication sessions", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("accepts only a token with a registered application role", () => {
    window.sessionStorage.setItem("schoolCrmToken", "valid-token");
    window.sessionStorage.setItem("schoolCrmRole", "ROLE_OFFICE");

    expect(hasRegisteredSession()).toBe(true);

    window.sessionStorage.setItem("schoolCrmRole", "DEMO");
    expect(hasRegisteredSession()).toBe(false);
  });

  it("replaces the previous account session when a new user signs in", () => {
    startRegisteredSession("admin-token", "admin", "ADMIN");
    startRegisteredSession("teacher-token", "teacher", "TEACHER");

    expect(window.sessionStorage.getItem("schoolCrmToken")).toBe("teacher-token");
    expect(window.sessionStorage.getItem("schoolCrmUsername")).toBe("teacher");
    expect(window.sessionStorage.getItem("schoolCrmRole")).toBe("TEACHER");
    expect(hasRegisteredSession()).toBe(true);
  });

  it("clears the registered session on logout", () => {
    startRegisteredSession("valid-token", "office", "OFFICE");
    window.localStorage.setItem("playschool-daycare-register", "stale local records");

    clearAuthenticationSession();

    expect(hasRegisteredSession()).toBe(false);
    expect(window.sessionStorage.length).toBe(0);
    expect(window.localStorage.getItem("playschool-daycare-register")).toBeNull();
  });
});
