import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { hasRegisteredSession } from "@/lib/auth-session";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    if (!hasRegisteredSession()) {
      throw redirect({ to: "/auth", replace: true });
    }
  },
  component: Outlet,
});
