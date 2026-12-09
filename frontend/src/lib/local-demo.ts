const enabledKey = "playschool-local-demo-enabled";
const sessionKey = "playschool-local-demo-session";

export function localDemoAvailable() {
  return (
    import.meta.env.DEV &&
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)
  );
}

export function enableLocalDemo(enabled: boolean) {
  if (!localDemoAvailable()) return;
  if (enabled) window.sessionStorage.setItem(enabledKey, "true");
  else clearLocalDemo();
}

export function localDemoEnabled() {
  return localDemoAvailable() && window.sessionStorage.getItem(enabledKey) === "true";
}

export function hasLocalDemoSession() {
  return localDemoEnabled() && window.sessionStorage.getItem(sessionKey) === "active";
}

export async function signInLocalDemo(username: string, password: string) {
  if (!import.meta.env.DEV || !localDemoEnabled()) return false;
  const { checkDemoCredentials } = await import("./local-demo-credentials");
  if (!checkDemoCredentials(username, password)) return false;
  window.sessionStorage.setItem(sessionKey, "active");
  return true;
}

export function clearLocalDemo() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(sessionKey);
  window.sessionStorage.removeItem(enabledKey);
}
