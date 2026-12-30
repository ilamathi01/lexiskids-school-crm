import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Clock,
} from "lucide-react";
import logoAsset from "@/assets/logo-asset";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create account · lexiskidsplayschool" },
      { name: "description", content: "Create a lexiskidsplayschool staff account" },
      { property: "og:title", content: "Create account · lexiskidsplayschool" },
      { property: "og:description", content: "Create a lexiskidsplayschool staff account" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SignupPage,
});

type Role = "Admin" | "Teacher" | "Office Admin";
const ROLES: Role[] = ["Admin", "Teacher", "Office Admin"];
const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 30; // seconds
const OTP_EXPIRY = 300; // seconds

type Step = "form" | "otp" | "done";

const inputCls =
  "h-11 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20";

function BrandPanel({ compact }: { compact?: boolean }) {
  return (
    <div
      className={
        compact
          ? "flex flex-col items-center gap-2 pb-2 pt-6 text-center"
          : "hidden flex-col items-center justify-center gap-4 rounded-l-3xl bg-gradient-to-b from-sky-100 to-sky-50 p-10 text-center md:flex"
      }
    >
      <img
        src={logoAsset.url}
        alt="Lexis Kids — education… reimagined!"
        className={compact ? "w-40" : "w-64 max-w-full"}
      />
      <p className="text-lg font-semibold text-sky-900">
        Little steps…
        <br />
        Big dreams…
      </p>
      {!compact && (
        <p className="max-w-xs text-sm text-sky-800/70">
          lexiskidsplayschool school &amp; daycare management — staff accounts only.
        </p>
      )}
    </div>
  );
}

function SignupPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("form");

  // form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  // otp state (simulated — no backend yet)
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));

  const [otpError, setOtpError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [expiresIn, setExpiresIn] = useState(OTP_EXPIRY);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (step !== "otp") return;
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown, step]);

  useEffect(() => {
    if (step !== "otp") return;
    if (expiresIn <= 0) return;
    const t = setTimeout(() => setExpiresIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [expiresIn, step]);

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e["name"] = "Enter your full name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      e["email"] = "Enter a valid email address";
    if (password.length < 8) e["password"] = "Password must be at least 8 characters";
    if (confirm !== password) e["confirm"] = "Passwords do not match";
    if (!role) e["role"] = "Select a role";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function sendCode() {
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: name.trim(),
          email: email.trim(),
          password,
          confirmPassword: password,
          requestedRole: role,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setOtpError(data.message || "Registration failed. Please try again.");
        return;
      }
      setOtp(Array(OTP_LENGTH).fill(""));
      setOtpError("");
      setExpiresIn(OTP_EXPIRY);
      setCooldown(RESEND_COOLDOWN);
    } catch {
      setOtpError("Unable to reach the server. Please try again.");
    }
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (submitting || !validate()) return;
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: name.trim(),
          email: email.trim(),
          password,
          confirmPassword: password,
          requestedRole: role,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setErrors({ email: data.message || "Registration failed. Please try again." });
        setSubmitting(false);
        return;
      }
      setSubmitting(false);
      setStep("otp");
      setCooldown(RESEND_COOLDOWN);
      setExpiresIn(OTP_EXPIRY);
    } catch {
      setErrors({ email: "Unable to reach the server. Please try again." });
      setSubmitting(false);
    }
  }

  function setOtpDigit(i: number, v: string) {
    const digit = v.replace(/\D/g, "").slice(-1);
    setOtp((prev) => {
      const next = [...prev];
      next[i] = digit;
      return next;
    });
    if (digit && i < OTP_LENGTH - 1) inputsRef.current[i + 1]?.focus();
  }

  function onOtpKeyDown(i: number, ev: React.KeyboardEvent<HTMLInputElement>) {
    if (ev.key === "Backspace" && !otp[i] && i > 0) {
      inputsRef.current[i - 1]?.focus();
      setOtp((prev) => {
        const next = [...prev];
        next[i - 1] = "";
        return next;
      });
    }
    if (ev.key === "ArrowLeft" && i > 0) inputsRef.current[i - 1]?.focus();
    if (ev.key === "ArrowRight" && i < OTP_LENGTH - 1) inputsRef.current[i + 1]?.focus();
  }

  function onOtpPaste(ev: React.ClipboardEvent) {
    ev.preventDefault();
    const digits = ev.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!digits) return;
    setOtp((prev) => prev.map((_, i) => digits[i] ?? ""));
    inputsRef.current[Math.min(digits.length, OTP_LENGTH - 1)]?.focus();
  }

  async function verify() {
    const code = otp.join("");
    if (code.length < OTP_LENGTH) {
      setOtpError("Enter all 6 digits");
      return;
    }
    setVerifying(true);
    setOtpError("");
    try {
      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code }),
      });
      const data = await response.json().catch(() => ({}));
      setVerifying(false);
      if (!response.ok) {
        setOtpError(data.message || "Invalid OTP. Please try again.");
        return;
      }
      setStep("done");
    } catch {
      setVerifying(false);
      setOtpError("Unable to reach the server. Please try again.");
    }
  }

  const needsApproval = role === "Admin" || role === "Office Admin";
  const mm = String(Math.floor(expiresIn / 60));
  const ss = String(expiresIn % 60).padStart(2, "0");

  return (
    <div className="flex min-h-screen items-center justify-center bg-sky-50/60 px-4 py-8">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl bg-card shadow-xl md:grid-cols-2">
        <BrandPanel />
        <div className="p-6 sm:p-10">
          <div className="md:hidden">
            <BrandPanel compact />
          </div>

          {step === "form" && (
            <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Create account</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Register for a lexiskidsplayschool staff account
                </p>
              </div>

              <div>
                <label htmlFor="su-name" className="mb-1 block text-sm font-medium text-foreground">
                  Full name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="su-name"
                    className={inputCls}
                    placeholder="e.g. Priya Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                  />
                </div>
                {errors["name"] && (
                  <p className="mt-1 text-xs text-destructive">{errors["name"]}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="su-email"
                  className="mb-1 block text-sm font-medium text-foreground"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="su-email"
                    type="email"
                    className={inputCls}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />
                </div>
                {errors["email"] && (
                  <p className="mt-1 text-xs text-destructive">{errors["email"]}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="su-password"
                  className="mb-1 block text-sm font-medium text-foreground"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="su-password"
                    type={showPw ? "text" : "password"}
                    className={`${inputCls} pr-10`}
                    placeholder="Minimum 8 characters"
                    maxLength={72}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    aria-label={showPw ? "Hide password" : "Show password"}
                    onClick={() => setShowPw((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors["password"] && (
                  <p className="mt-1 text-xs text-destructive">{errors["password"]}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="su-confirm"
                  className="mb-1 block text-sm font-medium text-foreground"
                >
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="su-confirm"
                    type={showConfirm ? "text" : "password"}
                    className={`${inputCls} pr-10`}
                    placeholder="Re-enter your password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                    onClick={() => setShowConfirm((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors["confirm"] && (
                  <p className="mt-1 text-xs text-destructive">{errors["confirm"]}</p>
                )}
              </div>

              <div>
                <label htmlFor="su-role" className="mb-1 block text-sm font-medium text-foreground">
                  Role
                </label>
                <div className="relative">
                  <ShieldCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <select
                    id="su-role"
                    className={`${inputCls} appearance-none`}
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                  >
                    <option value="">Select your role</option>
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                {errors["role"] && (
                  <p className="mt-1 text-xs text-destructive">{errors["role"]}</p>
                )}
                {needsApproval && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {role} accounts need approval from an existing administrator before sign-in.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                {submitting ? "Creating account…" : "Create account"}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>

              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link to="/auth" className="font-medium text-primary hover:underline">
                  Login
                </Link>
              </p>
            </form>
          )}

          {step === "otp" && (
            <div className="flex flex-col gap-4">
              <button
                type="button"
                onClick={() => setStep("form")}
                className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" /> Back to sign up
              </button>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Verify your email</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Check the confirmation email sent to{" "}
                  <span className="font-medium text-foreground">{email}</span>
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Use the confirmation link in your email. If your email contains a code, enter it
                  below.
                </p>
              </div>

              <div className="flex justify-between gap-2" onPaste={onOtpPaste}>
                {otp.map((d, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      inputsRef.current[i] = el;
                    }}
                    value={d}
                    onChange={(e) => setOtpDigit(i, e.target.value)}
                    onKeyDown={(e) => onOtpKeyDown(i, e)}
                    inputMode="numeric"
                    maxLength={1}
                    aria-label={`Digit ${i + 1}`}
                    className="h-12 w-11 rounded-xl border border-input bg-background text-center text-lg font-semibold text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                ))}
              </div>

              {otpError && <p className="text-xs text-destructive">{otpError}</p>}

              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                {expiresIn > 0 ? `Code expires in ${mm}:${ss}` : "Code expired"}
              </p>

              <button
                type="button"
                onClick={verify}
                disabled={verifying}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                {verifying ? "Verifying…" : "Verify code"}
              </button>

              <button
                type="button"
                onClick={sendCode}
                disabled={cooldown > 0}
                className="text-sm font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
              >
                {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
              </button>
            </div>
          )}

          {step === "done" && (
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <CheckCircle2 className="h-14 w-14 text-emerald-500" />
              <h1 className="text-2xl font-bold text-foreground">Email verified</h1>
              <p className="max-w-sm text-sm text-muted-foreground">
                Your email is verified. You can now sign in. Requested roles are not automatically
                granted.
              </p>
              <button
                type="button"
                onClick={() => navigate({ to: "/auth" })}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Go to Login <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
