import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import {
  enableLocalDemo,
  hasLocalDemoSession,
  localDemoAvailable,
  localDemoEnabled,
  signInLocalDemo,
} from "@/lib/local-demo";
import { Field, inputCls, PrimaryButton } from "@/components/shell/ui";
import logoAsset from "@/assets/logo-asset";
import { clearStoredToken, getStoredToken, isTokenExpired, setStoredToken } from "@/lib/session";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign In · Playschool Management System" },
      {
        name: "description",
        content: "Sign in to lexiskidsplayschool school and daycare management.",
      },
      { property: "og:title", content: "Sign In · lexiskidsplayschool." },
      { property: "og:description", content: "Secure staff sign-in for lexiskidsplayschool." },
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
  const [authView, setAuthView] = useState<"login" | "forgot" | "verify" | "reset">("login");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    setDemoAvailable(localDemoAvailable());
    setDemo(localDemoEnabled());
    if (hasLocalDemoSession()) {
      void navigate({ to: "/demo", replace: true });
      return;
    }
    const token = getStoredToken();
    if (token && isTokenExpired()) {
      clearStoredToken();
    } else if (active && token) {
      void navigate({ to: "/", replace: true });
    }
    return () => {
      active = false;
    };
  }, [navigate]);
  async function login(ev: React.FormEvent) {
    ev.preventDefault();
    setPending(true);
    setError("");
    try {
      if (demo) {
        if (!(await signInLocalDemo(email.trim(), password))) {
          setError("Incorrect username or password.");
          return;
        }
        await navigate({ to: "/demo", replace: true });
      } else {
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: email.trim(), password }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          setError(data.message || "Unable to sign in. Check your email and password.");
          setPending(false);
          return;
        }
        if (data.token) {
          setStoredToken(data.token);
        }
        await navigate({ to: "/", replace: true });
      }
    } catch {
      setError("Unable to sign in. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function requestReset(ev: React.FormEvent) {
    ev.preventDefault();
    setPending(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Unable to request password reset.");
      setNotice(data.message || "If the account exists, a reset OTP will be sent.");
      setAuthView("verify");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to request password reset.");
    } finally {
      setPending(false);
    }
  }

  async function verifyResetOtp(ev: React.FormEvent) {
    ev.preventDefault();
    setPending(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/auth/verify-reset-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), otp: otp.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Invalid or expired OTP.");
      setNotice(data.message || "OTP verified. Set your new password.");
      setAuthView("reset");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to verify OTP.");
    } finally {
      setPending(false);
    }
  }

  async function resetPassword(ev: React.FormEvent) {
    ev.preventDefault();
    setError("");
    setNotice("");
    if (newPassword.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setPending(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), otp: otp.trim(), newPassword }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Unable to reset password.");
      setNotice("Password reset successfully. You can now sign in.");
      setPassword("");
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
      setAuthView("login");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to reset password.");
    } finally {
      setPending(false);
    }
  }

  function backToLogin() {
    setAuthView("login");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setNotice("");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md rounded-[14px] border border-border bg-card p-6 shadow-card">
        <img src={logoAsset.url} alt="lexiskidsplayschool" className="mx-auto mb-4 w-40" />
        <h1 className="text-center text-xl font-bold text-ink">Playschool Management System</h1>
        <h2 className="mb-6 mt-2 text-center text-sm text-muted-foreground">
          {authView === "login"
            ? "Sign In"
            : authView === "forgot"
              ? "Forgot Password"
              : authView === "verify"
                ? "Verify OTP"
                : "Set New Password"}
        </h2>
        {authView === "login" && demoAvailable && (
          <label className="mb-4 flex min-h-11 items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={demo}
              onChange={(e) => {
                enableLocalDemo(e.target.checked);
                setDemo(e.target.checked);
                setEmail("");
                setPassword("");
                setError("");
              }}
            />
            Local demo
          </label>
        )}
        {notice && (
          <p role="status" className="mb-3 rounded-lg bg-muted p-3 text-sm text-ink">
            {notice}
          </p>
        )}
        {authView === "login" && (
          <>
            <form onSubmit={login} className="space-y-4">
              <Field t={demo ? "Username" : "Email address"}>
                <input
                  required
                  type={demo ? "text" : "email"}
                  autoComplete="username"
                  className={inputCls}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={pending}
                />
              </Field>
              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1 block text-[11px] font-semibold text-muted-foreground"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    required
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    className={`${inputCls} pr-12`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={pending}
                  />
                  <PrimaryButton
                    type="button"
                    variant="ghost"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-0 top-0 grid w-11 place-items-center px-0"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </PrimaryButton>
                </div>
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              {!demo && (
                <div className="text-right">
                  <button
                    type="button"
                    className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
                    onClick={() => {
                      setError("");
                      setNotice("");
                      setAuthView("forgot");
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
              )}
              <PrimaryButton
                type="submit"
                disabled={pending}
                className="flex w-full items-center justify-center gap-2"
              >
                <LogIn className="h-4 w-4" />
                {pending ? "Signing in…" : "Sign In"}
              </PrimaryButton>
            </form>
            <p className="mt-5 text-center text-sm text-muted-foreground">
              New here?{" "}
              <Link to="/signup" className="text-primary">
                Create account
              </Link>
            </p>
          </>
        )}
        {authView === "forgot" && (
          <form onSubmit={requestReset} className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Enter your registered email. If the account exists, we will send a one-time code.
            </p>
            <Field t="Registered email address">
              <input
                required
                type="email"
                autoComplete="email"
                className={inputCls}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={pending}
              />
            </Field>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <PrimaryButton type="submit" disabled={pending} className="w-full">
              {pending ? "Sending…" : "Send OTP"}
            </PrimaryButton>
            <button type="button" onClick={backToLogin} className="w-full text-sm text-primary">
              Back to sign in
            </button>
          </form>
        )}
        {authView === "verify" && (
          <form onSubmit={verifyResetOtp} className="space-y-4">
            <p className="text-sm text-muted-foreground">Enter the 6-digit code sent to {email}.</p>
            <Field t="6-digit OTP">
              <input
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                className={inputCls}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                disabled={pending}
              />
            </Field>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <PrimaryButton type="submit" disabled={pending || otp.length !== 6} className="w-full">
              {pending ? "Verifying…" : "Verify OTP"}
            </PrimaryButton>
            <button
              type="button"
              onClick={() => {
                setAuthView("forgot");
                setOtp("");
                setError("");
                setNotice("");
              }}
              className="w-full text-sm text-primary"
            >
              Request another OTP
            </button>
          </form>
        )}
        {authView === "reset" && (
          <form onSubmit={resetPassword} className="space-y-4">
            <Field t="New password">
              <input
                required
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                className={inputCls}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={pending}
              />
            </Field>
            <Field t="Confirm new password">
              <input
                required
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                className={inputCls}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={pending}
              />
            </Field>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <PrimaryButton type="submit" disabled={pending} className="w-full">
              {pending ? "Updating…" : "Reset Password"}
            </PrimaryButton>
          </form>
        )}
      </div>
    </main>
  );
}
