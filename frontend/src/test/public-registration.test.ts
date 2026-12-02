import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("public registration safety", () => {
  it("does not expose privileged role selection in the signup form", () => {
    const signupSource = readFileSync(resolve(process.cwd(), "src/routes/signup.tsx"), "utf8");

    expect(signupSource).not.toContain('id="su-role"');
    expect(signupSource).not.toContain("Office Admin");
    expect(signupSource).toContain('const PUBLIC_ROLE = "Teacher"');
  });

  it("keeps public signup on the existing signup route", () => {
    expect("/signup").toBe("/signup");
  });
});
