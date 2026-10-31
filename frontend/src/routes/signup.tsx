
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type {
  FormEvent,
  ClipboardEvent,
  KeyboardEvent,
} from "react";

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

import logoAsset from "@/assets/lexis-kids-logo.png.asset.json";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create account · lexiskidsplayschool" },
      {
        name: "description",
        content: "Create a lexiskidsplayschool staff account",
      },
    ],
  }),
  component: SignupPage,
});

const API_BASE = "http://localhost:8080/api/auth";

type Role = "ADMIN" | "TEACHER" | "OFFICE";
type Step = "form" | "otp" | "done";

const ROLES: { value: Role; label: string }[] = [
  { value: "ADMIN", label: "Admin" },
  { value: "TEACHER", label: "Teacher" },
  { value: "OFFICE", label: "Office Admin" },
];

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 30;
const OTP_EXPIRY = 300;

const inputCls =
  "h-11 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20";

type ApiResponse = {
  message?: string;
  error?: string;
};

async function postAuth(
  endpoint: string,
  payload: Record<string, string>,
): Promise<ApiResponse> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE}/${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      "Cannot connect to the backend. Check whether Spring Boot is running on port 8080.",
    );
  }

  const data = (await response.json().catch(() => ({}))) as ApiResponse;

  if (!response.ok) {
    throw new Error(
      data.message ||
        data.error ||
        `Request failed with status ${response.status}`,
    );
  }

  return data;
}

function BrandPanel({ compact = false }: { compact?: boolean }) {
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
        alt="Lexis Kids — education reimagined"
        className={compact ? "w-40" : "w-64 max-w-full"}
      />

      <p className="text-lg font-semibold text-sky-900">
        Little steps...
        <br />
        Big dreams...
      </p>

      {!compact && (
        <p className="max-w-xs text-sm text-sky-800/70">
          lexiskidsplayschool school and daycare management — staff accounts
          only.
        </p>
      )}
    </div>
  );
}

function SignupPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>("form");

  // Registration form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [role, setRole] = useState<Role | "">("");

  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  // OTP state
  const [otp, setOtp] = useState<string[]>(
    Array(OTP_LENGTH).fill(""),
  );
  const [otpError, setOtpError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [expiresIn, setExpiresIn] = useState(OTP_EXPIRY);

  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (step !== "otp" || cooldown <= 0) return;

    const timer = window.setTimeout(() => {
      setCooldown((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [cooldown, step]);

  useEffect(() => {
    if (step !== "otp" || expiresIn <= 0) return;

    const timer = window.setTimeout(() => {
      setExpiresIn((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [expiresIn, step]);

  function validate(): boolean {
    const nextErrors: Record<string, string> = {};

    if (name.trim().length < 2) {
      nextErrors.name = "Enter your full name";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Enter a valid email address";
    }

    if (password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters";
    }

    if (confirm !== password) {
      nextErrors.confirm = "Passwords do not match";
    }

    if (!role) {
      nextErrors.role = "Select a role";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function getRegistrationPayload(): Record<string, string> {
    if (!role) {
      throw new Error("Please select a role");
    }

    return {
      fullName: name.trim(),
      email: email.trim(),
      password,
      confirmPassword: confirm,
      requestedRole: role,
    };
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting || !validate()) return;

    setSubmitting(true);
    setErrors({});
    setOtpError("");

    try {
      await postAuth("register", getRegistrationPayload());

      setOtp(Array(OTP_LENGTH).fill(""));
      setExpiresIn(OTP_EXPIRY);
      setCooldown(RESEND_COOLDOWN);
      setStep("otp");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to create your account. Please try again.";

      setErrors({ submit: message });
    } finally {
      setSubmitting(false);
    }
  }

  async function sendCode() {
    if (submitting || cooldown > 0) return;

    setSubmitting(true);
    setOtpError("");

    try {
      // The backend register endpoint must generate and email a new OTP.
      await postAuth("register", getRegistrationPayload());

      setOtp(Array(OTP_LENGTH).fill(""));
      setExpiresIn(OTP_EXPIRY);
      setCooldown(RESEND_COOLDOWN);
      setOtpError("A new OTP has been requested. Check your email.");
    } catch (error) {
      setOtpError(
        error instanceof Error
          ? error.message
          : "Unable to resend OTP. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function setOtpDigit(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);

    setOtp((previous) => {
      const next = [...previous];
      next[index] = digit;
      return next;
    });

    if (digit && index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  }

  function onOtpKeyDown(
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === "Backspace" && !otp[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();

      setOtp((previous) => {
        const next = [...previous];
        next[index - 1] = "";
        return next;
      });
    }

    if (event.key === "ArrowLeft" && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  }

  function onOtpPaste(event: ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();

    const digits = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);

    if (!digits) return;

    setOtp(
      Array.from(
        { length: OTP_LENGTH },
        (_, index) => digits[index] ?? "",
      ),
    );

    inputsRef.current[
      Math.min(digits.length, OTP_LENGTH - 1)
    ]?.focus();
  }

  async function verify() {
    const code = otp.join("");

    if (code.length !== OTP_LENGTH) {
      setOtpError("Enter all 6 digits");
      return;
    }

    setVerifying(true);
    setOtpError("");

    try {
      await postAuth("verify-otp", {
        email: email.trim(),
        code,
      });

      setStep("done");
    } catch (error) {
      setOtpError(
        error instanceof Error
          ? error.message
          : "Unable to verify OTP. Please try again.",
      );
    } finally {
      setVerifying(false);
    }
  }

  const minutes = String(Math.floor(expiresIn / 60));
  const seconds = String(expiresIn % 60).padStart(2, "0");

  return (
    <div className="flex min-h-screen items-center justify-center bg-sky-50/60 px-4 py-8">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl bg-card shadow-xl md:grid-cols-2">
        <BrandPanel />

        <div className="p-6 sm:p-10">
          <div className="md:hidden">
            <BrandPanel compact />
          </div>

          {step === "form" && (
            <form
              onSubmit={onSubmit}
              noValidate
              className="flex flex-col gap-4"
            >
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  Create account
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Register for a lexiskidsplayschool staff account
                </p>
              </div>

              <div>
                <label
                  htmlFor="su-name"
                  className="mb-1 block text-sm font-medium text-foreground"
                >
                  Full name
                </label>

                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="su-name"
                    className={inputCls}
                    placeholder="e.g. Priya Sharma"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    autoComplete="name"
                  />
                </div>

                {errors.name && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.name}
                  </p>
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
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                  />
                </div>

                {errors.email && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.email}
                  </p>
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
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                  />

                  <button
                    type="button"
                    aria-label={showPw ? "Hide password" : "Show password"}
                    onClick={() => setShowPw((current) => !current)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  >
                    {showPw ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {errors.password && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.password}
                  </p>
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
                    onChange={(event) => setConfirm(event.target.value)}
                    autoComplete="new-password"
                  />

                  <button
                    type="button"
                    aria-label={
                      showConfirm ? "Hide password" : "Show password"
                    }
                    onClick={() =>
                      setShowConfirm((current) => !current)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  >
                    {showConfirm ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {errors.confirm && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.confirm}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="su-role"
                  className="mb-1 block text-sm font-medium text-foreground"
                >
                  Select Your Role
                </label>

                <div className="relative">
                  <ShieldCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <select
                    id="su-role"
                    className={`${inputCls} appearance-none`}
                    value={role}
                    onChange={(event) =>
                      setRole(event.target.value as Role | "")
                    }
                    required
                  >
                    <option value="">Select your role</option>

                    {ROLES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                {errors.role && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.role}
                  </p>
                )}
              </div>

              {errors.submit && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.submit}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                {submitting ? "Creating account..." : "Create account"}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>

              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link
                  to="/auth"
                  className="font-medium text-primary hover:underline"
                >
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
                <ArrowLeft className="h-4 w-4" />
                Back to sign up
              </button>

              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  Verify your email
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Enter the six-digit verification code sent to{" "}
                  <span className="font-medium text-foreground">
                    {email}
                  </span>
                  .
                </p>
              </div>

              <div
                className="flex justify-between gap-2"
                onPaste={onOtpPaste}
              >
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(element) => {
                      inputsRef.current[index] = element;
                    }}
                    value={digit}
                    onChange={(event) =>
                      setOtpDigit(index, event.target.value)
                    }
                    onKeyDown={(event) =>
                      onOtpKeyDown(index, event)
                    }
                    inputMode="numeric"
                    maxLength={1}
                    aria-label={`Digit ${index + 1}`}
                    className="h-12 w-11 rounded-xl border border-input bg-background text-center text-lg font-semibold text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                ))}
              </div>

              {otpError && (
                <p role="status" className="text-xs text-destructive">
                  {otpError}
                </p>
              )}

              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                {expiresIn > 0
                  ? `Code expires in ${minutes}:${seconds}`
                  : "Code expired. Request a new code."}
              </p>

              <button
                type="button"
                onClick={verify}
                disabled={verifying || expiresIn <= 0}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                {verifying ? "Verifying..." : "Verify code"}
              </button>

              <button
                type="button"
                onClick={sendCode}
                disabled={cooldown > 0 || submitting}
                className="text-sm font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
              >
                {submitting
                  ? "Sending..."
                  : cooldown > 0
                    ? `Resend code in ${cooldown}s`
                    : "Resend code"}
              </button>
            </div>
          )}

          {step === "done" && (
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <CheckCircle2 className="h-14 w-14 text-emerald-500" />

              <h1 className="text-2xl font-bold text-foreground">
                Email verified
              </h1>

              <p className="max-w-sm text-sm text-muted-foreground">
                Your email has been verified and your account has been
                created. You can now try signing in.
              </p>

              <button
                type="button"
                onClick={() => navigate({ to: "/auth" })}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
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
