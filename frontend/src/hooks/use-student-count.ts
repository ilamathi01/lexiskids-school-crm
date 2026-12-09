import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useStudentCount() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["dashboard", "active-student-count"],

    queryFn: async (): Promise<number> => {
      const { count, error } = await supabase
        .from("student_profiles")
        .select("student_id", {
          count: "exact",
          head: true,
        })
        .eq("details->>status", "Active");

      if (error) {
        console.error("Student count error:", error.message);
        throw error;
      }

      return count ?? 0;
    },

    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 5000,
  });

  useEffect(() => {
    const channel = supabase
      .channel("dashboard-active-students")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "student_profiles",
        },
        () => {
          void queryClient.invalidateQueries({
            queryKey: ["dashboard", "active-student-count"],
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return query;
}
