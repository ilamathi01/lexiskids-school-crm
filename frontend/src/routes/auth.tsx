import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
<<<<<<< HEAD
import { useEffect, useState } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { enableLocalDemo, hasLocalDemoSession, localDemoAvailable, localDemoEnabled, signInLocalDemo } from "@/lib/local-demo";
import { Field, inputCls, PrimaryButton } from "@/components/shell/ui";
import logoAsset from "@/assets/lexis-kids-logo.png.asset.json";
=======
import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, LogIn, KeyRound, ArrowLeft } from "lucide-react";

import {
  enableLocalDemo,
  hasLocalDemoSession,
  localDemoAvailable,
  localDemoEnabled,
  clearLocalDemo,
} from "@/lib/local-demo";

import { PrimaryButton } from "@/components/shell/ui";

const API_BASE = "/api/auth";

type ApiMessage = {
  message?: string;
};

type LoginResponse = {
  token?: string;
  username?: string;
  role?: string;
  message?: string;
};
>>>>>>> origin/master

async function postAuth<T>(
  endpoint: string,
  payload: Record<string, string>,
): Promise<T> {
  const response = await fetch(`${API_BASE}/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  const result = (await response.json().catch(() => ({}))) as T & ApiMessage;

  if (!response.ok) {
    throw new Error(
      result.message || `Request failed (${response.status})`,
    );
  }

  return result;
}

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Sign In · Playschool Management System" },
    { name: "description", content: "Sign in to lexiskidsplayschool school and daycare management." },
    { property: "og:title", content: "Sign In · Playschool Management System" },
    { property: "og:description", content: "Secure staff sign-in for lexiskidsplayschool." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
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
<<<<<<< HEAD
=======

  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const [resetStep, setResetStep] = useState<
    "email" | "otp" | "password"
  >("email");

  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetMessage, setResetMessage] = useState("");

>>>>>>> origin/master
  useEffect(() => {
    let active = true;
    setDemoAvailable(localDemoAvailable());
    setDemo(localDemoEnabled());
    if (hasLocalDemoSession()) { void navigate({ to: "/demo", replace: true }); return; }
    supabase.auth.getUser().then(({ data }) => {
      if (active && data.user) void navigate({ to: "/", replace: true });
    });
    return () => { active = false; };
  }, [navigate]);
<<<<<<< HEAD
  async function login(ev: React.FormEvent) {
    ev.preventDefault();
    setPending(true); setError("");
    try {
      if (demo) {
        if (!await signInLocalDemo(email.trim(), password)) { setError("Incorrect username or password."); return; }
        await navigate({ to: "/demo", replace: true });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) { setError("Unable to sign in. Check your email and password."); return; }
        await navigate({ to: "/", replace: true });
      }
    } catch { setError("Unable to sign in. Please try again."); }
    finally { setPending(false); }
  }
  return <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
    <div className="w-full max-w-md rounded-[14px] border border-border bg-card p-6 shadow-card">
      <img src={logoAsset.url} alt="lexiskidsplayschool" className="mx-auto mb-4 w-40" />
      <h1 className="text-center text-xl font-bold text-ink">Playschool Management System</h1>
      <h2 className="mb-6 mt-2 text-center text-sm text-muted-foreground">Sign In</h2>
      {demoAvailable && <label className="mb-4 flex min-h-11 items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={demo} onChange={e => { enableLocalDemo(e.target.checked); setDemo(e.target.checked); setEmail(""); setPassword(""); setError(""); }} />Local demo</label>}
      <form onSubmit={login} className="space-y-4">
        <Field t={demo ? "Username" : "Email address"}><input required type={demo ? "text" : "email"} autoComplete="username" className={inputCls} value={email} onChange={e => setEmail(e.target.value)} disabled={pending} /></Field>
        <div><label htmlFor="login-password" className="mb-1 block text-[11px] font-semibold text-muted-foreground">Password</label><div className="relative"><input id="login-password" required type={showPassword ? "text" : "password"} autoComplete="current-password" className={`${inputCls} pr-12`} value={password} onChange={e => setPassword(e.target.value)} disabled={pending} /><PrimaryButton type="button" variant="ghost" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword(v => !v)} className="absolute right-0 top-0 grid w-11 place-items-center px-0">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</PrimaryButton></div></div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <PrimaryButton type="submit" disabled={pending} className="flex w-full items-center justify-center gap-2"><LogIn className="h-4 w-4" />{pending ? "Signing in…" : "Sign In"}</PrimaryButton>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">New here? <Link to="/signup" className="text-primary">Create account</Link></p>
    </div>
  </main>;
}
=======

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setPending(true);
    setError("");
    setResetMessage("");

    try {
      const endpoint = demo ? "demo-login" : "login";

      const result = await postAuth<LoginResponse>(endpoint, {
        username: email.trim(),
        password,
      });

      if (!result.token || !result.role) {
        setError(
          "Login response is missing the token or role. Please check the backend response.",
        );
        return;
      }

      const role = result.role
        .trim()
        .toUpperCase()
        .replace(/^ROLE_/, "");

      if (demo) {
        if (role !== "DEMO") {
          setError("Invalid demo authentication response.");
          return;
        }

        sessionStorage.setItem(
          "playschool-local-demo-session",
          "active",
        );

        sessionStorage.setItem("schoolCrmToken", result.token);
        sessionStorage.setItem(
          "schoolCrmUsername",
          result.username || "local-demo",
        );
        sessionStorage.setItem("schoolCrmRole", "DEMO");

        await navigate({ to: "/demo", replace: true });
        return;
      }

      if (!["ADMIN", "TEACHER", "OFFICE"].includes(role)) {
        setError(`Unsupported account role: ${result.role}`);
        return;
      }

      clearLocalDemo();

      sessionStorage.setItem("schoolCrmToken", result.token);
      sessionStorage.setItem(
        "schoolCrmUsername",
        result.username || email.trim(),
      );
      sessionStorage.setItem("schoolCrmRole", role);

      await navigate({ to: "/", replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the backend.",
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
    setPassword("");

    enableLocalDemo(next);
  }

  function openForgotPassword() {
    setShowForgotPassword(true);
    setResetStep("email");
    setError("");
    setResetMessage("");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
  }

  function closeForgotPassword() {
    setShowForgotPassword(false);
    setResetStep("email");
    setResetMessage("");
    setError("");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
  }

  async function requestPasswordReset(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setPending(true);
    setError("");
    setResetMessage("");

    try {
      const result = await postAuth<ApiMessage>(
        "forgot-password",
        {
          email: email.trim(),
        },
      );

      setResetMessage(
        result.message ||
          "If the account exists, a reset OTP will be sent.",
      );

      setResetStep("otp");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to request password reset.",
      );
    } finally {
      setPending(false);
    }
  }

  async function verifyResetOtp(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!/^[0-9]{6}$/.test(otp)) {
      setError("Enter a valid 6-digit OTP.");
      return;
    }

    setPending(true);
    setError("");
    setResetMessage("");

    try {
      const result = await postAuth<ApiMessage>(
        "verify-reset-otp",
        {
          email: email.trim(),
          otp,
        },
      );

      setResetMessage(
        result.message || "OTP verified successfully.",
      );

      setResetStep("password");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "OTP verification failed.",
      );
    } finally {
      setPending(false);
    }
  }

  async function resetPassword(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");
    setResetMessage("");

    if (newPassword.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (newPassword.length > 72) {
      setError("Password must not exceed 72 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setPending(true);

    try {
      const result = await postAuth<ApiMessage>(
        "reset-password",
        {
          email: email.trim(),
          newPassword,
        },
      );

      setResetMessage(
        result.message || "Password reset successfully.",
      );

      setPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setOtp("");

      setShowForgotPassword(false);
      setResetStep("email");
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Password reset failed.",
      );
    } finally {
      setPending(false);
    }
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

          {demoAvailable && !showForgotPassword && (
            <div className="mb-5 rounded-xl border border-border p-3">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={demo}
                  onChange={toggleDemo}
                  className="h-4 w-4 accent-primary"
                />
                Local Demo
              </label>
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
                    {demo ? "Demo username" : "Email address"}
                  </label>

                  <input
                    id="email"
                    type={demo ? "text" : "email"}
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={
                      demo ? "Enter demo username" : "you@example.com"
                    }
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

                  {!demo && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={openForgotPassword}
                        className="text-sm font-semibold text-primary hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}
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

              {!demo && (
                <p className="mt-6 text-center text-sm text-muted-foreground">
                  Don&apos;t have an account?{" "}
                  <Link
                    to="/signup"
                    className="font-semibold text-primary hover:underline"
                  >
                    Create account
                  </Link>
                </p>
              )}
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
                  {resetStep === "email" &&
                    "Enter your registered email address to receive an OTP."}

                  {resetStep === "otp" &&
                    "Enter the 6-digit OTP sent to your registered email."}

                  {resetStep === "password" &&
                    "Create a new password for your account."}
                </p>
              </div>

              {resetStep === "email" && (
                <form
                  onSubmit={requestPasswordReset}
                  className="space-y-4"
                >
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
                        setError("");
                      }}
                      placeholder="you@example.com"
                      className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-primary"
                    />
                  </div>

                  <PrimaryButton
                    type="submit"
                    className="w-full"
                    disabled={pending}
                  >
                    {pending ? "Sending OTP..." : "Send OTP"}
                  </PrimaryButton>
                </form>
              )}

              {resetStep === "otp" && (
                <form
                  onSubmit={verifyResetOtp}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <label
                      htmlFor="reset-otp"
                      className="text-sm font-medium text-foreground"
                    >
                      6-digit OTP
                    </label>

                    <input
                      id="reset-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      pattern="[0-9]{6}"
                      required
                      value={otp}
                      onChange={(event) => {
                        setOtp(
                          event.target.value.replace(/\D/g, "").slice(0, 6),
                        );
                        setError("");
                      }}
                      placeholder="Enter OTP"
                      className="h-11 w-full rounded-xl border border-input bg-background px-3 text-center text-lg tracking-[0.4em] text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-primary"
                    />
                  </div>

                  <PrimaryButton
                    type="submit"
                    className="w-full"
                    disabled={pending}
                  >
                    {pending ? "Verifying..." : "Verify OTP"}
                  </PrimaryButton>

                  <button
                    type="button"
                    onClick={() => {
                      setResetStep("email");
                      setOtp("");
                      setError("");
                      setResetMessage("");
                    }}
                    className="w-full text-sm font-semibold text-primary hover:underline"
                  >
                    Change email address
                  </button>
                </form>
              )}

              {resetStep === "password" && (
                <form
                  onSubmit={resetPassword}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <label
                      htmlFor="new-password"
                      className="text-sm font-medium text-foreground"
                    >
                      New password
                    </label>

                    <input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={72}
                      required
                      value={newPassword}
                      onChange={(event) =>
                        setNewPassword(event.target.value)
                      }
                      placeholder="At least 8 characters"
                      className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-primary"
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="confirm-password"
                      className="text-sm font-medium text-foreground"
                    >
                      Confirm new password
                    </label>

                    <input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={72}
                      required
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      placeholder="Re-enter new password"
                      className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-primary"
                    />
                  </div>

                  <PrimaryButton
                    type="submit"
                    className="w-full"
                    disabled={pending}
                  >
                    {pending ? "Updating password..." : "Reset Password"}
                  </PrimaryButton>
                </form>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                >
                  {error}
                </div>
              )}

              {resetMessage && (
                <div
                  role="status"
                  className="mt-4 rounded-xl border border-border bg-muted p-3 text-sm text-foreground"
                >
                  {resetMessage}
                </div>
              )}

              <button
                type="button"
                onClick={closeForgotPassword}
                className="mt-5 flex w-full items-center justify-center gap-2 text-sm font-semibold text-primary hover:underline"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Sign In
              </button>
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
>>>>>>> origin/master
