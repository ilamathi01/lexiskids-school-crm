
import { useState } from "react";

import { useQueryClient } from "@tanstack/react-query";
import {
  useNavigate,
  useRouter,
} from "@tanstack/react-router";

import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";

import {
  clearAuthenticationSession,
  clearLocalDemo,
  hasLocalDemoSession,
} from "@/lib/local-demo";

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

      const isDemoSession =
        hasLocalDemoSession() ||
        (
          typeof window !== "undefined" &&
          window.sessionStorage.getItem("schoolCrmRole") === "DEMO"
        );

      // Local Demo uses backend-issued demo credentials.
      // It does not require a Supabase sign-out.
      if (!isDemoSession) {
        const {
          data,
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          throw sessionError;
        }

        // Only sign out from Supabase when a Supabase
        // session actually exists.
        if (data.session) {
          const { error: signOutError } =
            await supabase.auth.signOut();

          if (signOutError) {
            throw signOutError;
          }
        }
      }
    } catch (cause: unknown) {
      logoutError = cause;
    } finally {
      // Clear both Local Demo and API authentication state.
      clearLocalDemo();
      clearAuthenticationSession();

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
      toast.error(
        "Local session cleared, but server sign-out could not be confirmed.",
      );
    } else {
      toast.success("Logged out successfully");
    }
  }

  return {
    logout,
    pending,
  };
}
