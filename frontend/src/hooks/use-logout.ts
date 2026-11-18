import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { clearLocalDemo } from "@/lib/local-demo";

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function logout() {
    if (pending) return;
    setPending(true);

    try {
      await queryClient.cancelQueries();
      queryClient.clear();

      clearLocalDemo();

      sessionStorage.removeItem("schoolCrmToken");
      sessionStorage.removeItem("schoolCrmUsername");
      sessionStorage.removeItem("schoolCrmRole");

      router.clearCache();
      await router.invalidate();

      await navigate({ to: "/auth", replace: true });
      toast.success("Logged out successfully");
    } catch {
      toast.error("Error logging out.");
    } finally {
      setPending(false);
    }
  }

  return { logout, pending };
}
