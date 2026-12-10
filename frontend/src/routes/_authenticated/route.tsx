import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("lexiskids_jwt") : null;
    if (!token) throw redirect({ to: "/auth", replace: true });
  },
  component: Outlet,
});
