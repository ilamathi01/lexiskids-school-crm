import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { clearStoredToken } from "@/lib/session";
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
    if (hasLocalDemoSession()) clearLocalDemo();
    else clearStoredToken();
    await navigate({ to: "/auth", replace: true });
    router.clearCache();
    await router.invalidate();
    toast.success("Logged out successfully");
    setPending(false);
  }
  return { logout, pending };
}
