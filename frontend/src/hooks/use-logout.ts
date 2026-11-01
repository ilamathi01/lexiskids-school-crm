
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";

import { clearLocalDemo } from "@/lib/local-demo";

export function useLogout() {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);

  async function logout() {
    if (pending) return;

    setPending(true);

    try {
      // Clear demo session and demo authentication if applicable.
      clearLocalDemo();

      // Clear all application authentication values.
      sessionStorage.removeItem("schoolCrmToken");
      sessionStorage.removeItem("schoolCrmUsername");
      sessionStorage.removeItem("schoolCrmRole");

      // Return to the login page.
      await navigate({
        to: "/auth",
        replace: true,
      });
    } finally {
      setPending(false);
    }
  }

  return {
    logout,
    pending,
  };
}
