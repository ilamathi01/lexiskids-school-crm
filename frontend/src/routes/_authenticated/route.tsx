import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { clearStoredToken, getStoredToken, isTokenExpired } from "@/lib/session";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const token = getStoredToken();
    if (!token || isTokenExpired()) {
      clearStoredToken();
      throw redirect({ to: "/auth", replace: true });
    }
  },
  component: Outlet,
});
