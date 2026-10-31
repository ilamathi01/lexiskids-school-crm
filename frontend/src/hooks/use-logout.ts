
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";

export function useLogout() {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);

  async function logout() {
    if (pending) return;

    setPending(true);

    try {
      sessionStorage.removeItem("schoolCrmToken");
      sessionStorage.removeItem("schoolCrmUsername");
      sessionStorage.removeItem("schoolCrmRole");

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
