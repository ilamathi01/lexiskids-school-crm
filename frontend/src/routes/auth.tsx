
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, LogIn, KeyRound } from "lucide-react";

import {
  enableLocalDemo,
  hasLocalDemoSession,
  localDemoAvailable,
  localDemoEnabled,
  signInLocalDemo,
} from "@/lib/local-demo";

import { PrimaryButton } from "@/components/shell/ui";

const API_BASE = "https://localhost:8080/api/auth";

type LoginResponse = {
  token?: string;
  username?: string;
  role?: string;
  message?: string;
};

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign In · Playschool Management System" },
      {
        name: "description",
        content: "Sign in to Lexis Kids Playschool CRM.",
      },
      {
        property: "og:title",
        content: "Sign In · Playschool Management System",
      },
      {
        property: "og:description",
        content: "Secure staff sign-in for Lexis Kids Playschool.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [demoAvailable, setDemoAvailable] = useState(false);
  const [demo, setDemo] = useState(false);

  // Forgot password UI state
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetMessage, setResetMessage] = useState("");

  useEffect(() => {
    setDemoAvailable(localDemoAvailable());
    setDemo(localDemoEnabled());

    if (hasLocalDemoSession()) {
      void navigate({ to: "/demo", replace: true });
    }
  }, [navigate]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setResetMessage("");

    try {
      if (demo) {
        const success = await signInLocalDemo(
          email.trim(),
          password,
        );

        if (!success) {
          setError("Incorrect demo username or password.");
          return;
        }

        await navigate({ to: "/demo", replace: true });
        return;
      }

      const response = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          username: email.trim(),
          password,
        }),
      });

      const result = (await response.json().catch(() => ({}))) as LoginResponse;

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          setError("Incorrect email or password.");
        } else {
          setError(
            result.message ||
              `Login failed (${response.status}). Please try again.`,
          );
        }
        return;
      }

      if (!result.token || !result.role) {
        setError(
          "Login response is missing the token or role. Check your backend LoginResponse.",
        );
        return;
      }

      const role = result.role
        .trim()
        .toUpperCase()
        .replace(/^ROLE_/, "");

      if (!["ADMIN", "TEACHER", "OFFICE"].includes(role)) {
        setError(`Unsupported account role: ${result.role}`);
        return;
      }

      sessionStorage.setItem("schoolCrmToken", result.token);
      sessionStorage.setItem(
        "schoolCrmUsername",
        result.username || email.trim(),
      );
      sessionStorage.setItem("schoolCrmRole", role);

      await navigate({ to: "/", replace: true });
    } catch {
      setError(
        "Cannot connect to the backend. Make sure Spring Boot is running on port 8080.",
      );
    } finally {
      setPending(false);
    }
  }

  function toggleDemo() {
    const next = !demo;
    setDemo(next);
    setError("");
    setResetMessage("");

    enableLocalDemo(next);
  }

  function openForgotPassword() {
    setShowForgotPassword(true);
    setError("");
    setResetMessage("");
  }

  function closeForgotPassword() {
    setShowForgotPassword(false);
    setResetMessage("");
  }

  function requestPasswordReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResetMessage(
      "Password reset API is not configured yet. Backend-la email OTP verification and password reset endpoints add pannina dhaan password reset work aagum.",
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <section className="w-full max-w-md">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <img
              src="/lexis-kids-logo.png"
              alt="Lexis Kids Logo"
              className="mb-4 h-16 w-auto object-contain"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />

            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Welcome back
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Sign in to Lexis Kids Playschool CRM
            </p>
          </div>

          {demoAvailable && (
            <div className="mb-5 rounded-xl border border-border p-3">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={demo}
                  onChange={toggleDemo}
                  className="h-4 w-4 accent-primary"
                />
                Use local demo mode
              </label>

              <p className="mt-1 pl-7 text-xs text-muted-foreground">
                Demo mode uses local demo data instead of backend login.
              </p>
            </div>
          )}

          {!showForgotPassword ? (
            <>
              <form onSubmit={login} className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="email"
                    className="text-sm font-medium text-foreground"
                  >
                    Email address
                  </label>

                  <input
                    id="email"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-foreground"
                  >
                    Password
                  </label>

                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Enter your password"
                      className="h-11 w-full rounded-xl border border-input bg-background px-3 pr-11 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-primary"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={openForgotPassword}
                      className="text-sm font-semibold text-primary hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                  >
                    {error}
                  </div>
                )}

                <PrimaryButton
                  type="submit"
                  className="w-full"
                  disabled={pending}
                >
                  {pending ? (
                    "Signing in..."
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <LogIn className="h-4 w-4" />
                      Sign In
                    </span>
                  )}
                </PrimaryButton>
              </form>

              <p className="mt-6 text-center text-sm text-muted-foreground">
                Don&apos;t have an account?{" "}
                <Link
                  to="/signup"
                  className="font-semibold text-primary hover:underline"
                >
                  Create account
                </Link>
              </p>
            </>
          ) : (
            <section>
              <div className="mb-5 text-center">
                <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
                  <KeyRound className="h-6 w-6" />
                </div>

                <h2 className="text-xl font-bold text-foreground">
                  Forgot password?
                </h2>

                <p className="mt-2 text-sm text-muted-foreground">
                  Enter your registered email to begin password recovery.
                </p>
              </div>

              <form onSubmit={requestPasswordReset} className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="reset-email"
                    className="text-sm font-medium text-foreground"
                  >
                    Registered email address
                  </label>

                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setResetMessage("");
                    }}
                    placeholder="you@example.com"
                    className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </div>

                {resetMessage && (
                  <div
                    role="status"
                    className="rounded-xl border border-border bg-muted p-3 text-sm text-foreground"
                  >
                    {resetMessage}
                  </div>
                )}

                <PrimaryButton type="submit" className="w-full">
                  Continue
                </PrimaryButton>

                <button
                  type="button"
                  onClick={closeForgotPassword}
                  className="w-full text-sm font-semibold text-primary hover:underline"
                >
                  Back to Sign In
                </button>
              </form>
            </section>
          )}
        </div>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Lexis Kids Playschool Management System
        </p>
      </section>
    </main>
  );
}
