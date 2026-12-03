import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/api";
import { calendarQuery, saveCalendarEvent } from "@/lib/calendar-store";

vi.mock("@/api", () => ({ apiRequest: vi.fn() }));

const event = {
  id: 8,
  title: "Workshop",
  eventDate: "2026-11-30",
  endDate: "2026-12-02",
  eventTime: "09:30:00",
  eventType: "Workshops",
  description: "Activity",
  location: "Hall",
};

describe("backend calendar", () => {
  beforeEach(() => {
    vi.mocked(apiRequest).mockReset();
  });

  it("requests overlapping dates and maps event fields", async () => {
    vi.mocked(apiRequest).mockResolvedValue([event]);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const events = await client.fetchQuery(calendarQuery(2026, 11));

    expect(apiRequest).toHaveBeenCalledWith(
      "/calendar/range?startDate=2026-12-01&endDate=2026-12-31",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(events).toEqual([
      {
        id: "8",
        title: "Workshop",
        start_date: "2026-11-30",
        end_date: "2026-12-02",
        time: "09:30",
        category: "Workshops",
        description: "Activity",
        location: "Hall",
      },
    ]);
  });

  it("saves all event fields through the backend", async () => {
    vi.mocked(apiRequest).mockResolvedValue(event);

    const saved = await saveCalendarEvent({
      title: " Workshop ",
      start_date: "2026-11-30",
      end_date: "2026-12-02",
      time: "09:30",
      category: "Workshops",
      description: " Activity ",
      location: " Hall ",
    });

    expect(saved.id).toBe("8");
    const call = vi.mocked(apiRequest).mock.calls[0];
    if (!call) throw new Error("Calendar request was not made.");
    const [path, options] = call;
    expect(path).toBe("/calendar");
    expect(options?.method).toBe("POST");
    expect(JSON.parse(String(options?.body))).toEqual({
      title: "Workshop",
      eventDate: "2026-11-30",
      endDate: "2026-12-02",
      eventTime: "09:30",
      eventType: "Workshops",
      description: "Activity",
      location: "Hall",
    });
  });

  it("rejects unrecognized backend categories instead of mislabeling them", async () => {
    vi.mocked(apiRequest).mockResolvedValue([{ ...event, eventType: "Unknown" }]);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await expect(client.fetchQuery(calendarQuery(2026, 11))).rejects.toThrow(
      "Unknown calendar event category",
    );
  });
});
