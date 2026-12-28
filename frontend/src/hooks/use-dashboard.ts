
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchActiveStudents,
  fetchUpcomingEvents,
  fetchModuleSummary,
  fetchDemoSummary,
  fetchDemoStudents,
} from "@/lib/dashboard-store";
import { AUTH_CHANGED_EVENT, getSessionOwner } from "@/lib/session";
import { deviceDate } from "@/lib/calendar-events";

const EXPENSES_UPDATED_EVENT = "lexis-expenses-updated";

export function useDashboard(enabled: boolean, demo = false) {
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

  // Demo sessions have no Cloud access; the dashboard mirrors the same
  // browser-local stores the individual modules read from.
  const demoOptions = {
    enabled: demo,
    staleTime: 0,
    refetchOnMount: "always" as const,
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  };

  const demoStudents = useQuery({
    ...demoOptions,
    queryKey: ["dashboard-demo", "students"],
    queryFn: ({ signal }) => fetchDemoStudents(signal),
  });

  const demoSummary = useQuery({
    ...demoOptions,
    queryKey: ["dashboard-demo", "summary", today],
    queryFn: ({ signal }) => fetchDemoSummary(today, signal),
  });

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

  // Refresh demo dashboard when local module data changes.
  useEffect(() => {
    if (!demo) return;

    const refresh = () => {
      void client.invalidateQueries({ queryKey: ["dashboard-demo"] });
    };

    window.addEventListener("storage", refresh);
    window.addEventListener("lexis-fees-updated", refresh);
    window.addEventListener("playschool-daycare-updated", refresh);
    window.addEventListener(EXPENSES_UPDATED_EVENT, refresh);

    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("lexis-fees-updated", refresh);
      window.removeEventListener("playschool-daycare-updated", refresh);
      window.removeEventListener(EXPENSES_UPDATED_EVENT, refresh);
    };
  }, [client, demo]);

  // Refresh production dashboard when backend module data changes.
  useEffect(() => {
    if (!enabled || !owner) return;

    const refresh = () => {
      void client.invalidateQueries({ queryKey: ["dashboard-local", owner] });
    };

    window.addEventListener("storage", refresh);
    window.addEventListener("lexis-fees-updated", refresh);
    window.addEventListener("playschool-daycare-updated", refresh);
    window.addEventListener(EXPENSES_UPDATED_EVENT, refresh);
    window.addEventListener(AUTH_CHANGED_EVENT, refresh);

    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("lexis-fees-updated", refresh);
      window.removeEventListener("playschool-daycare-updated", refresh);
      window.removeEventListener(EXPENSES_UPDATED_EVENT, refresh);
      window.removeEventListener(AUTH_CHANGED_EVENT, refresh);
    };
  }, [client, enabled, owner]);

  return {
    students,
    events,
    moduleSummary,
    demoStudents,
    demoSummary,
    today,
    available: enabled && !!owner,
  };
}
