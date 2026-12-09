import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearLocalDemo,
  enableLocalDemo,
  hasLocalDemoSession,
  localDemoAvailable,
  localDemoEnabled,
  signInLocalDemo,
} from "@/lib/local-demo";

describe("Local-only demo", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });
  it("rejects demo opt-in and stored sessions outside development", async () => {
    vi.stubEnv("DEV", false);
    window.sessionStorage.setItem("playschool-local-demo-enabled", "true");
    window.sessionStorage.setItem("playschool-local-demo-session", "active");
    expect(localDemoAvailable()).toBe(false);
    expect(hasLocalDemoSession()).toBe(false);
    expect(await signInLocalDemo("wrong", "wrong")).toBe(false);
  });
  it("requires explicit enabling and never accepts invalid credentials", async () => {
    expect(await signInLocalDemo("wrong", "wrong")).toBe(false);
    enableLocalDemo(true);
    expect(localDemoEnabled()).toBe(localDemoAvailable());
    expect(await signInLocalDemo("wrong", "wrong")).toBe(false);
    expect(hasLocalDemoSession()).toBe(false);
  });
  it("clears both local demo opt-in and session on logout", () => {
    window.sessionStorage.setItem("playschool-local-demo-enabled", "true");
    window.sessionStorage.setItem("playschool-local-demo-session", "active");
    clearLocalDemo();
    expect(hasLocalDemoSession()).toBe(false);
    expect(window.sessionStorage.length).toBe(0);
  });
});
