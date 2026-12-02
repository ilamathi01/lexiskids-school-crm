import { useState } from "react";

import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";

import { toast } from "sonner";

import { clearAuthenticationSession, clearDemoData, clearLocalDemo } from "@/lib/local-demo";

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const router = useRouter();

  const [pending, setPending] = useState(false);

  async function logout() {
    if (pending) {
      return;
    }

    setPending(true);

    let logoutError: unknown = null;

    try {
      await queryClient.cancelQueries();
    } catch (cause: unknown) {
      logoutError = cause;
    } finally {
      // Clear both Local Demo and API authentication state.
      clearLocalDemo();
      clearAuthenticationSession();
      clearDemoData();

      // Remove cached user-specific application data.
      queryClient.clear();

      // Clear TanStack Router's cached route data.
      router.clearCache();

      try {
        await navigate({
          to: "/auth",
          replace: true,
        });

        await router.invalidate();
      } catch (cause: unknown) {
        logoutError ??= cause;
      }

      setPending(false);
    }

    if (logoutError) {
      toast.error("Your session was cleared, but logout did not finish cleanly.");
    } else {
      toast.success("Logged out successfully");
    }
  }

  return {
    logout,
    pending,
  };
}
