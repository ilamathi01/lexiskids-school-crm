import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchActiveStudents,
  fetchUpcomingEvents,
  fetchModuleSummary,
} from "@/lib/dashboard-store";
import { deviceDate } from "@/lib/calendar-events";

export function useDashboard(enabled: boolean) {
  const client = useQueryClient();
  const [today, setToday] = useState(() => deviceDate());
  useEffect(() => {
    const timer = window.setInterval(() => setToday(deviceDate()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const auth = useQuery({
    queryKey: ["dashboard-auth"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      return data.user?.id ?? null;
    },
    staleTime: 0,
    refetchOnMount: "always",
  });
  useEffect(() => {
    if (!enabled) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      client.setQueryData(["dashboard-auth"], session?.user.id ?? null);
    });
    return () => subscription.unsubscribe();
  }, [client, enabled]);
  const userId = auth.data;
  const options = {
    enabled: enabled && !!userId && !auth.isError,
    staleTime: 0,
    refetchOnMount: "always" as const,
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  };
  const students = useQuery({
    ...options,
    queryKey: ["dashboard-live", userId, "students"],
    queryFn: ({ signal }) => fetchActiveStudents(signal),
  });
  const events = useQuery({
    ...options,
    queryKey: ["dashboard-live", userId, "events", today],
    queryFn: ({ signal }) => fetchUpcomingEvents(today, signal),
  });
  const moduleSummary = useQuery({
    ...options,
    queryKey: ["dashboard-local", userId, today],
    queryFn: ({ signal }) => fetchModuleSummary(today, signal, userId!),
  });
  useEffect(() => {
    if (!enabled || !userId) return;
    const refresh = () => {
      void client.invalidateQueries({ queryKey: ["dashboard-local", userId] });
    };
    window.addEventListener("storage", refresh);
    window.addEventListener("lexis-fees-updated", refresh);
    window.addEventListener("playschool-daycare-updated", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("lexis-fees-updated", refresh);
      window.removeEventListener("playschool-daycare-updated", refresh);
    };
  }, [client, enabled, userId]);
  useEffect(() => {
    if (!enabled || !userId) return;
    const channel = supabase
      .channel(`dashboard-live-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "student_profiles" }, () => {
        void client.invalidateQueries({ queryKey: ["dashboard-live", userId, "students"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "calendar_events" }, () => {
        void client.invalidateQueries({ queryKey: ["dashboard-live", userId, "events"] });
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [client, enabled, userId]);
  return {
    students,
    events,
    moduleSummary,
    today,
    available: enabled && !!userId && !auth.isError,
  };
}
