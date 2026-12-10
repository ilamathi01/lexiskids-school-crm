import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchActiveStudents,
  fetchUpcomingEvents,
  fetchModuleSummary,
} from "@/lib/dashboard-store";
import { AUTH_CHANGED_EVENT, getSessionOwner } from "@/lib/session";
import { deviceDate } from "@/lib/calendar-events";

export function useDashboard(enabled: boolean) {
  const client = useQueryClient();
  const [today, setToday] = useState(() => deviceDate());
  const [owner, setOwner] = useState<string | null>(() => (enabled ? getSessionOwner() : null));

  useEffect(() => {
    const timer = window.setInterval(() => setToday(deviceDate()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const sync = () => setOwner(getSessionOwner());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(AUTH_CHANGED_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(AUTH_CHANGED_EVENT, sync);
    };
  }, [enabled]);

  const options = {
    enabled: enabled && !!owner,
    staleTime: 0,
    refetchOnMount: "always" as const,
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  };
  const students = useQuery({
    ...options,
    queryKey: ["dashboard-live", owner, "students"],
    queryFn: ({ signal }) => fetchActiveStudents(signal),
  });
  const events = useQuery({
    ...options,
    queryKey: ["dashboard-live", owner, "events", today],
    queryFn: ({ signal }) => fetchUpcomingEvents(today, signal),
  });
  const moduleSummary = useQuery({
    ...options,
    queryKey: ["dashboard-local", owner, today],
    queryFn: ({ signal }) => fetchModuleSummary(today, signal, owner ?? ""),
  });

  useEffect(() => {
    if (!enabled || !owner) return;
    const refresh = () => {
      void client.invalidateQueries({ queryKey: ["dashboard-local", owner] });
    };
    window.addEventListener("storage", refresh);
    window.addEventListener("lexis-fees-updated", refresh);
    window.addEventListener("playschool-daycare-updated", refresh);
    window.addEventListener(AUTH_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("lexis-fees-updated", refresh);
      window.removeEventListener("playschool-daycare-updated", refresh);
      window.removeEventListener(AUTH_CHANGED_EVENT, refresh);
    };
  }, [client, enabled, owner]);

  return {
    students,
    events,
    moduleSummary,
    today,
    available: enabled && !!owner,
  };
}
