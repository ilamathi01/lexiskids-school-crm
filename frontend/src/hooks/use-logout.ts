import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { clearLocalDemo, hasLocalDemoSession } from "@/lib/local-demo";

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  async function logout() {
    if (pending) return;
    setPending(true);
    await queryClient.cancelQueries();
    queryClient.clear();
    if (hasLocalDemoSession()) {
      clearLocalDemo();
      await navigate({ to: "/auth", replace: true });
      router.clearCache();
      await router.invalidate();
      toast.success("Logged out successfully");
      setPending(false);
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Unable to log out. Please try again.");
      setPending(false);
      return;
    }
    await navigate({ to: "/auth", replace: true });
    toast.success("Logged out successfully");
    setPending(false);
  }
  return { logout, pending };
}
