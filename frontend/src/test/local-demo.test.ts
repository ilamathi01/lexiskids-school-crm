import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearLocalDemo,
  clearDemoData,
  enableLocalDemo,
  hasLocalDemoSession,
  hasRegisteredSession,
  localDemoAvailable,
  localDemoEnabled,
  signInLocalDemo,
  setServerLocalDemoAvailability,
  startLocalDemoSession,
  startRegisteredSession,
} from "@/lib/local-demo";

describe("Local-only demo authentication", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.stubEnv("DEV", true);
  });

  afterEach(() => {
    window.sessionStorage.clear();
    vi.unstubAllEnvs();
  });

  it("is available only in development", () => {
    vi.stubEnv("DEV", false);

    expect(localDemoAvailable()).toBe(false);
  });

  it("does not enable demo outside development", () => {
    vi.stubEnv("DEV", false);

    enableLocalDemo(true);

    expect(localDemoEnabled()).toBe(false);
    expect(hasLocalDemoSession()).toBe(false);
  });

  it("allows demo when the backend explicitly enables it", () => {
    vi.stubEnv("DEV", false);
    setServerLocalDemoAvailability(true);

    enableLocalDemo(true);

    expect(localDemoAvailable()).toBe(true);
    expect(localDemoEnabled()).toBe(true);
  });

  it("clears a demo session when the backend disables demo", () => {
    vi.stubEnv("DEV", false);
    setServerLocalDemoAvailability(true);
    enableLocalDemo(true);
    startLocalDemoSession("demo-token");

    setServerLocalDemoAvailability(false);

    expect(localDemoAvailable()).toBe(false);
    expect(hasLocalDemoSession()).toBe(false);
    expect(window.sessionStorage.getItem("schoolCrmToken")).toBeNull();
  });

  it("requires explicit enabling before sign in", async () => {
    const authenticate = vi.fn().mockResolvedValue({
      token: "demo-token",
      username: "demo-user",
      role: "DEMO",
    });

    const result = await signInLocalDemo("demo-user", "password", authenticate);

    expect(result).toBe(false);
    expect(authenticate).not.toHaveBeenCalled();
  });

  it("does not accept invalid credentials", async () => {
    enableLocalDemo(true);

    const authenticate = vi.fn().mockResolvedValue(null);

    const result = await signInLocalDemo("wrong", "wrong", authenticate);

    expect(result).toBe(false);
    expect(hasLocalDemoSession()).toBe(false);
  });

  it("does not accept an invalid backend role", async () => {
    enableLocalDemo(true);

    const authenticate = vi.fn().mockResolvedValue({
      token: "some-token",
      username: "normal-user",
      role: "ADMIN",
    });

    const result = await signInLocalDemo("normal-user", "password", authenticate);

    expect(result).toBe(false);
    expect(hasLocalDemoSession()).toBe(false);
  });

  it("does not accept an empty authentication token", async () => {
    enableLocalDemo(true);

    const authenticate = vi.fn().mockResolvedValue({
      token: " ",
      username: "demo-user",
      role: "DEMO",
    });

    const result = await signInLocalDemo("demo-user", "password", authenticate);

    expect(result).toBe(false);
    expect(hasLocalDemoSession()).toBe(false);
  });

  it("does not sign in when authenticator is missing", async () => {
    enableLocalDemo(true);

    const result = await signInLocalDemo("demo-user", "password");

    expect(result).toBe(false);
    expect(hasLocalDemoSession()).toBe(false);
  });

  it("does not use local hardcoded credentials outside development", async () => {
    vi.stubEnv("DEV", false);
    setServerLocalDemoAvailability(true);
    enableLocalDemo(true);

    const result = await signInLocalDemo("playschooladmin", "admin");

    expect(result).toBe(false);
    expect(hasLocalDemoSession()).toBe(false);
  });

  it("creates a session after successful DEMO authentication", async () => {
    enableLocalDemo(true);

    const authenticate = vi.fn().mockResolvedValue({
      token: "valid-demo-token",
      username: "demo-user",
      role: "DEMO",
    });

    const result = await signInLocalDemo("demo-user", "password", authenticate);

    expect(result).toBe(true);
    expect(hasLocalDemoSession()).toBe(true);

    expect(window.sessionStorage.getItem("schoolCrmToken")).toBe("valid-demo-token");

    expect(window.sessionStorage.getItem("schoolCrmUsername")).toBe("demo-user");

    expect(window.sessionStorage.getItem("schoolCrmRole")).toBe("DEMO");
  });

  it("rejects backend authentication errors", async () => {
    enableLocalDemo(true);

    const authenticate = vi.fn().mockRejectedValue(new Error("Authentication failed"));

    const result = await signInLocalDemo("demo-user", "password", authenticate);

    expect(result).toBe(false);
    expect(hasLocalDemoSession()).toBe(false);
  });

  it("requires an enabled demo mode to start a session", () => {
    expect(() => {
      startLocalDemoSession("valid-token");
    }).toThrow("Local Demo is not enabled.");
  });

  it("rejects an empty token", () => {
    enableLocalDemo(true);

    expect(() => {
      startLocalDemoSession(" ");
    }).toThrow("Demo authentication token is missing.");
  });

  it("clears demo session and opt-in on logout", () => {
    enableLocalDemo(true);
    startLocalDemoSession("valid-token");

    clearLocalDemo();

    expect(localDemoEnabled()).toBe(false);
    expect(hasLocalDemoSession()).toBe(false);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("preserves a normal ADMIN session when clearing demo mode", () => {
    window.sessionStorage.setItem("schoolCrmToken", "admin-token");

    window.sessionStorage.setItem("schoolCrmUsername", "admin");

    window.sessionStorage.setItem("schoolCrmRole", "ADMIN");

    clearLocalDemo();

    expect(window.sessionStorage.getItem("schoolCrmToken")).toBe("admin-token");

    expect(window.sessionStorage.getItem("schoolCrmRole")).toBe("ADMIN");
  });

  it("recognizes a registered backend session without Supabase", () => {
    startRegisteredSession("registered-token", "teacher@example.com", "TEACHER");

    expect(hasRegisteredSession()).toBe(true);
  });

  it("does not accept missing credentials or a demo role as a registered session", () => {
    expect(hasRegisteredSession()).toBe(false);

    window.sessionStorage.setItem("schoolCrmToken", "demo-token");
    window.sessionStorage.setItem("schoolCrmRole", "DEMO");

    expect(hasRegisteredSession()).toBe(false);
  });

  it("clears previous authentication when enabling demo mode", () => {
    window.sessionStorage.setItem("schoolCrmToken", "old-token");

    window.sessionStorage.setItem("schoolCrmRole", "ADMIN");

    enableLocalDemo(true);

    expect(window.sessionStorage.getItem("schoolCrmToken")).toBeNull();

    expect(localDemoEnabled()).toBe(true);
  });

  it("clears demo state before starting a registered session", () => {
    enableLocalDemo(true);
    startLocalDemoSession("demo-token", "demo-user");
    window.localStorage.setItem("playschool-students", '[{"id":"DEMO"}]');
    window.localStorage.setItem("lexis-expenses-v1", '[{"id":"DEMO"}]');

    startRegisteredSession("registered-token", "registered@example.com", "TEACHER");

    expect(localDemoEnabled()).toBe(false);
    expect(hasLocalDemoSession()).toBe(false);
    expect(window.sessionStorage.getItem("schoolCrmRole")).toBe("TEACHER");
    expect(window.localStorage.getItem("playschool-students")).toBeNull();
    expect(window.localStorage.getItem("lexis-expenses-v1")).toBeNull();
  });

  it("clearDemoData removes only isolated demo records", () => {
    window.localStorage.setItem("playschool-students", "demo");
    window.localStorage.setItem("lexis-expenses-v1", "demo");
    window.localStorage.setItem("production-unrelated-key", "keep");

    clearDemoData();

    expect(window.localStorage.getItem("playschool-students")).toBeNull();
    expect(window.localStorage.getItem("lexis-expenses-v1")).toBeNull();
    expect(window.localStorage.getItem("production-unrelated-key")).toBe("keep");
  });

  it("uses only a DEMO role after enabling local demo", () => {
    enableLocalDemo(true);

    expect(() => startLocalDemoSession("demo-token", "demo-user")).not.toThrow();
    expect(hasLocalDemoSession()).toBe(true);
    expect(window.sessionStorage.getItem("schoolCrmRole")).toBe("DEMO");
  });
});
