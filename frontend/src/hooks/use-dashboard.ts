
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchActiveStudents,
  fetchUpcomingEvents,
  fetchModuleSummary,
  fetchDemoSummary,
  fetchDemoStudents,
} from "@/lib/dashboard-store";

import {
  AUTH_CHANGED_EVENT,
  getSessionOwner,
} from "@/lib/session";

import { deviceDate } from "@/lib/calendar-events";

// Local events are only relevant to demo mode.
const EXPENSES_UPDATED_EVENT = "lexis-expenses-updated";

// Dispatch this event after a successful backend mutation.
export const BACKEND_DATA_UPDATED_EVENT =
  "lexikids-backend-data-updated";

const LIVE_REFETCH_INTERVAL = 30_000;
const DEMO_REFETCH_INTERVAL = 30_000;

export function useDashboard(
  enabled: boolean,
  demo = false,
) {
  const client = useQueryClient();

  const [today, setToday] = useState(() => deviceDate());

  const [owner, setOwner] = useState<string | null>(
    () => (enabled && !demo ? getSessionOwner() : null),
  );

  const previousOwner = useRef<string | null>(owner);

  // --------------------------------------------------
  // DATE SYNCHRONIZATION
  // --------------------------------------------------

  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentDate = deviceDate();

      setToday((previous) =>
        previous === currentDate ? previous : currentDate,
      );
    }, 60_000);

    return () => window.clearInterval(timer);
  }, []);

  // --------------------------------------------------
  // AUTHENTICATION SYNCHRONIZATION
  // --------------------------------------------------

  useEffect(() => {
    if (!enabled || demo) {
      setOwner(null);
      return;
    }

    const syncOwner = () => {
      setOwner(getSessionOwner());
    };

    syncOwner();

    window.addEventListener("storage", syncOwner);

    window.addEventListener(
      AUTH_CHANGED_EVENT,
      syncOwner,
    );

    return () => {
      window.removeEventListener("storage", syncOwner);

      window.removeEventListener(
        AUTH_CHANGED_EVENT,
        syncOwner,
      );
    };
  }, [enabled, demo]);

  // --------------------------------------------------
  // CLEAR PREVIOUS USER CACHE
  // --------------------------------------------------

  useEffect(() => {
    const previous = previousOwner.current;

    if (previous && previous !== owner) {
      client.removeQueries({
        queryKey: ["dashboard-live", previous],
      });
    }

    previousOwner.current = owner;
  }, [client, owner]);

  // --------------------------------------------------
  // DEMO QUERY CONFIGURATION
  // --------------------------------------------------

  const demoOptions = {
    enabled: enabled && demo,

    staleTime: 0,

    refetchInterval: DEMO_REFETCH_INTERVAL,

    refetchOnMount: "always" as const,

    refetchOnWindowFocus: true,

    refetchOnReconnect: true,
  };

  const demoStudents = useQuery({
    ...demoOptions,

    queryKey: ["dashboard-demo", "students"],

    queryFn: ({ signal }) =>
      fetchDemoStudents(signal),
  });

  const demoSummary = useQuery({
    ...demoOptions,

    queryKey: ["dashboard-demo", "summary", today],

    queryFn: ({ signal }) =>
      fetchDemoSummary(today, signal),
  });

  // --------------------------------------------------
  // PRODUCTION QUERY CONFIGURATION
  // --------------------------------------------------

  const liveEnabled =
    enabled && !demo && !!owner;

  const liveOptions = {
    enabled: liveEnabled,

    staleTime: 10_000,

    refetchInterval: LIVE_REFETCH_INTERVAL,

    refetchOnMount: "always" as const,

    refetchOnWindowFocus: true,

    refetchOnReconnect: true,
  };

  // --------------------------------------------------
  // LIVE STUDENT DATA
  // --------------------------------------------------

  const students = useQuery({
    ...liveOptions,

    queryKey: [
      "dashboard-live",
      owner,
      "students",
    ],

    queryFn: ({ signal }) =>
      fetchActiveStudents(signal),
  });

  // --------------------------------------------------
  // LIVE CALENDAR DATA
  // --------------------------------------------------

  const events = useQuery({
    ...liveOptions,

    queryKey: [
      "dashboard-live",
      owner,
      "events",
      today,
    ],

    queryFn: ({ signal }) =>
      fetchUpcomingEvents(today, signal),
  });

  // --------------------------------------------------
  // LIVE DASHBOARD SUMMARY
  // --------------------------------------------------

  const moduleSummary = useQuery({
    ...liveOptions,

    queryKey: [
      "dashboard-live",
      owner,
      "summary",
      today,
    ],

    queryFn: ({ signal }) =>
      fetchModuleSummary(
        today,
        signal,
        owner!,
      ),
  });

  // --------------------------------------------------
  // DEMO MODE REFRESH
  // --------------------------------------------------

  useEffect(() => {
    if (!enabled || !demo) return;

    const refreshDemo = () => {
      void client.invalidateQueries({
        queryKey: ["dashboard-demo"],
      });
    };

    const eventsToListen = [
      "storage",
      "lexis-fees-updated",
      "playschool-daycare-updated",
      EXPENSES_UPDATED_EVENT,
    ];

    eventsToListen.forEach((eventName) => {
      window.addEventListener(
        eventName,
        refreshDemo,
      );
    });

    return () => {
      eventsToListen.forEach((eventName) => {
        window.removeEventListener(
          eventName,
          refreshDemo,
        );
      });
    };
  }, [client, enabled, demo]);

  // --------------------------------------------------
  // PRODUCTION BACKEND REFRESH
  // --------------------------------------------------

  useEffect(() => {
    if (!liveEnabled || !owner) return;

    const refreshLive = () => {
      void client.invalidateQueries({
        queryKey: ["dashboard-live", owner],
      });
    };

    window.addEventListener(
      BACKEND_DATA_UPDATED_EVENT,
      refreshLive,
    );

    return () => {
      window.removeEventListener(
        BACKEND_DATA_UPDATED_EVENT,
        refreshLive,
      );
    };
  }, [client, liveEnabled, owner]);

  // --------------------------------------------------
  // RETURN DASHBOARD QUERIES
  // --------------------------------------------------

  return {
    students,
    events,
    moduleSummary,

    demoStudents,
    demoSummary,

    today,

    available: liveEnabled,
  };
}
