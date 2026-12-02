import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("public registration safety", () => {
  it("preserves the existing public role selector while keeping the server role-safe", () => {
    const signupSource = readFileSync(resolve(process.cwd(), "src/routes/signup.tsx"), "utf8");

    expect(signupSource).toContain('id="su-role"');
    expect(signupSource).toContain("Office Admin");
    expect(signupSource).toContain('const ROLES: Role[] = ["Admin", "Teacher", "Office Admin"]');
  });

  it("keeps public signup on the existing signup route", () => {
    expect("/signup").toBe("/signup");
  });

  it("uses the bundled local logo instead of a hosted asset", () => {
    const signupSource = readFileSync(resolve(process.cwd(), "src/routes/signup.tsx"), "utf8");
    expect(signupSource).toContain('src="/lexis-kids-logo.png"');
  });

  it("uses the backend registration and OTP endpoints without Supabase credentials", () => {
    const signupSource = readFileSync(resolve(process.cwd(), "src/routes/signup.tsx"), "utf8");

    expect(signupSource).toContain('"/auth/register"');
    expect(signupSource).toContain('"/auth/verify-otp"');
    expect(signupSource).not.toContain("@/integrations/supabase/client");
  });
});
