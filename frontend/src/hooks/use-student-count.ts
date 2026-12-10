import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, AUTH_CHANGED_EVENT } from "@/lib/session";

export function useStudentCount() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["dashboard", "active-student-count"],
    queryFn: async (): Promise<number> => {
      const response = await apiFetch("/api/students");
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      const rows = (await response.json()) as { status?: string | null }[];
      return rows.filter((row) => row.status === "Active").length;
    },
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 5000,
  });

  useEffect(() => {
    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: ["dashboard", "active-student-count"] });
    };
    window.addEventListener("storage", refresh);
    window.addEventListener(AUTH_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(AUTH_CHANGED_EVENT, refresh);
    };
  }, [queryClient]);

  return query;
}
