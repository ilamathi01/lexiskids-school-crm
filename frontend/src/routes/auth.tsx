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

const TOKEN_KEY = "lexiskids_jwt";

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

function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

function setStoredToken(token: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
}

function clearStoredToken() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
}

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [demoAvailable, setDemoAvailable] = useState(false);
  const [demo, setDemo] = useState(false);
  useEffect(() => {
    let active = true;
    setDemoAvailable(localDemoAvailable());
    setDemo(localDemoEnabled());
    if (hasLocalDemoSession()) {
      void navigate({ to: "/demo", replace: true });
      return;
    }
    const token = getStoredToken();
    if (active && token) void navigate({ to: "/", replace: true });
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
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md rounded-[14px] border border-border bg-card p-6 shadow-card">
        <img src={logoAsset.url} alt="lexiskidsplayschool" className="mx-auto mb-4 w-40" />
        <h1 className="text-center text-xl font-bold text-ink">Playschool Management System</h1>
        <h2 className="mb-6 mt-2 text-center text-sm text-muted-foreground">Sign In</h2>
        {demoAvailable && (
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
      </div>
    </main>
  );
}
