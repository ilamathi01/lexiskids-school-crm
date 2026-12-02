import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
  useNavigate: () => navigate,
}));

import { Route } from "@/routes/auth";

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  navigate.mockClear();
});

describe("registered login page", () => {
  it("renders the normal login recovery and registration links", () => {
    const LoginPage = Route.options.component;
    render(<LoginPage />);

    expect(screen.getByRole("img", { name: "Lexis Kids Logo" })).toHaveAttribute(
      "src",
      "/lexis-kids-logo.png",
    );
    expect(screen.getByText("Forgot password?")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/signup");
  });
});
