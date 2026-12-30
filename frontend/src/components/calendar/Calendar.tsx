import { Component, Suspense, useEffect, useState, type ReactNode } from "react";
import { useLocation } from "@tanstack/react-router";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  MapPin,
  Clock,
  LoaderCircle,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  Chip,
  Field,
  PageHeader,
  PrimaryButton,
  Sheet,
  inputCls,
} from "@/components/shell/ui";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  calendarQuery,
  deleteCalendarEvent,
  saveCalendarEvent,
  updateCalendarEvent,
} from "@/lib/calendar-store";
import { hasSessionRole } from "@/lib/session";
import {
  calendarMonth,
  deviceDate,
  eventCategories,
  eventsInMonth,
  eventsOnDate,
  monthGrid,
  pad,
  validateEvent,
  type CalendarEvent,
  type EventCategory,
  type EventDraft,
} from "@/lib/calendar-events";

export { eventCategories } from "@/lib/calendar-events";
const catCls: Record<EventCategory, { dot: string; pill: string }> = {
  "Government holidays": { dot: "bg-pending", pill: "bg-pending-soft text-pending" },
  "School holidays": { dot: "bg-expense", pill: "bg-expense-soft text-expense" },
  "Special days": { dot: "bg-activity", pill: "bg-activity-soft text-activity" },
  Events: { dot: "bg-primary", pill: "bg-primary-soft text-primary" },
  PTM: { dot: "bg-daycare", pill: "bg-daycare-soft text-daycare" },
  Workshops: { dot: "bg-primary", pill: "bg-primary-soft text-primary" },
  Celebrations: { dot: "bg-activity", pill: "bg-activity-soft text-activity" },
  "Field trips": { dot: "bg-income", pill: "bg-income-soft text-income" },
};
const fmtDate = (date: string) =>
  new Date(date + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const fmtTime = (time: string) => {
  if (!time) return "All day";
  const [h = 0, m = 0] = time.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
};
const eventDate = (event: CalendarEvent) =>
  fmtDate(event.start_date) +
  (event.end_date && event.end_date !== event.start_date ? ` – ${fmtDate(event.end_date)}` : "");

class CalendarError extends Component<
  { children: ReactNode; retry: () => void },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    if (this.state.failed)
      return (
        <>
          <PageHeader title="Calendar" />
          <div className="page-content pt-3">
            <p role="alert" className="mb-3 text-sm text-expense">
              Events could not be loaded. Please try again.
            </p>
            <PrimaryButton
              onClick={() => {
                this.props.retry();
                this.setState({ failed: false });
              }}
            >
              Retry
            </PrimaryButton>
          </div>
        </>
      );
    return this.props.children;
  }
}
export function CalendarModule({ demo: demoProp }: { demo?: boolean } = {}) {
  const client = useQueryClient();
  const location = useLocation();
  if (demoProp || location.pathname === "/demo")
    return (
      <>
        <PageHeader title="Calendar" />
        <div className="page-content pt-3 text-sm text-muted-foreground">
          Calendar events sync with the school Cloud database and are unavailable in the local demo.
          Sign in with a staff account to view and save events.
        </div>
      </>
    );
  return (
    <CalendarError
      retry={() => {
        void client.resetQueries({ queryKey: ["calendar-events"] });
      }}
    >
      <Suspense
        fallback={
          <>
            <PageHeader title="Calendar" />
            <div
              className="page-content flex items-center gap-2 py-6 text-sm text-muted-foreground"
              role="status"
            >
              <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" />
              Loading events…
            </div>
          </>
        }
      >
        <LiveCalendar />
      </Suspense>
    </CalendarError>
  );
}
function LiveCalendar() {
  const client = useQueryClient();
  const canEdit = hasSessionRole("ADMIN", "OFFICE");
  const isAdmin = hasSessionRole("ADMIN");
  const [now, setNow] = useState(() => new Date());
  const [ym, setYm] = useState(() => calendarMonth());
  const {
    data: events = [],
    isFetching,
    isPending,
    isError,
    refetch,
  } = useQuery(calendarQuery(ym.y, ym.m));
  const [cat, setCat] = useState<EventCategory | "All">("All");
  const [sel, setSel] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [details, setDetails] = useState<CalendarEvent | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [viewAll, setViewAll] = useState(false);
  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = window.setInterval(update, 30000);
    window.addEventListener("focus", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, []);
  const today = deviceDate(now);
  const prefix = `${ym.y}-${pad(ym.m + 1)}`;
  const monthLabel = new Date(ym.y, ym.m, 1).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
  const monthEvents = eventsInMonth(events, ym.y, ym.m, cat);
  const shown = sel ? eventsOnDate(monthEvents, sel) : monthEvents;
  const visible = viewAll || sel ? shown : shown.slice(0, 6);
  const { first, days } = monthGrid(ym.y, ym.m);
  const move = (offset: number) => {
    const next = new Date(ym.y, ym.m + offset, 1);
    setYm(calendarMonth(next));
    setSel(null);
    setViewAll(false);
  };
  const goToday = () => {
    const date = new Date();
    setNow(date);
    setYm(calendarMonth(date));
    setSel(deviceDate(date));
    setViewAll(false);
  };

  return (
    <>
      <PageHeader
        title="Calendar"
        action={
          canEdit ? (
            <PrimaryButton onClick={() => setAdding(true)}>+ Add Event</PrimaryButton>
          ) : undefined
        }
      />
      <div className="page-content space-y-3 pt-3">
        <div className="filter-strip flex gap-2 overflow-x-auto pb-1">
          {(["All", ...eventCategories] as const).map((c) => (
            <Chip
              key={c}
              active={cat === c}
              onClick={() => {
                setCat(c);
                setViewAll(false);
              }}
            >
              {c}
            </Chip>
          ))}
        </div>
        <Card className="p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-11 w-11 text-ink"
              onClick={() => move(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft />
            </Button>
            <p aria-live="polite" className="text-[14px] font-bold text-ink">
              {monthLabel}
            </p>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" onClick={goToday}>
                Today
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 text-ink"
                onClick={() => move(1)}
                aria-label="Next month"
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-muted-foreground">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <span key={d} className="py-2">
                {d}
              </span>
            ))}
          </div>
          <TooltipProvider delayDuration={200}>
            <div className="grid grid-cols-7 gap-1" aria-label="Calendar dates">
              {Array.from({ length: first }, (_, i) => (
                <span key={`blank${i}`} />
              ))}
              {Array.from({ length: days }, (_, i) => {
                const iso = `${prefix}-${pad(i + 1)}`;
                const dayEvents = eventsOnDate(monthEvents, iso);
                const selected = sel === iso;
                const current = today === iso;
                const cell = (
                  <Button
                    variant="ghost"
                    aria-label={fmtDate(iso)}
                    aria-pressed={selected}
                    aria-current={current ? "date" : undefined}
                    onClick={() => {
                      setSel(iso);
                      setViewAll(false);
                    }}
                    className={`h-14 min-w-0 flex-col gap-1 rounded-lg border px-0 py-1 text-[12px] font-semibold motion-reduce:transition-none ${selected ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground" : current ? "border-primary bg-primary-soft text-primary hover:bg-primary-soft" : "border-border/50 text-ink hover:bg-primary-soft hover:text-primary"}`}
                  >
                    <span>{i + 1}</span>
                    <span className="flex h-2.5 items-center justify-center gap-0.5">
                      {dayEvents.slice(0, 3).map((e) => (
                        <span
                          key={e.id}
                          className={`h-1.5 w-1.5 rounded-full ${selected ? "bg-primary-foreground" : catCls[e.category].dot}`}
                        />
                      ))}
                      {dayEvents.length > 3 && (
                        <span className="text-[8px]">+{dayEvents.length - 3}</span>
                      )}
                    </span>
                  </Button>
                );
                return dayEvents.length ? (
                  <Tooltip key={iso}>
                    <TooltipTrigger asChild>{cell}</TooltipTrigger>
                    <TooltipContent className="max-w-64 whitespace-normal">
                      <div className="space-y-1">
                        {dayEvents.map((e) => (
                          <p key={e.id}>{e.title}</p>
                        ))}
                      </div>
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <span key={iso} className="contents">
                    {cell}
                  </span>
                );
              })}
            </div>
          </TooltipProvider>
        </Card>
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-[13px] font-bold text-ink">
            {sel ? `${fmtDate(sel)} Events` : `${monthLabel} Events`}
          </p>
          <div className="flex items-center gap-2">
            {isFetching && (
              <span role="status" className="text-xs text-muted-foreground">
                Updating…
              </span>
            )}
            {sel && (
              <Button variant="ghost" size="sm" onClick={() => setSel(null)}>
                Month Events
              </Button>
            )}
            {!sel && shown.length > 6 && (
              <Button variant="ghost" size="sm" onClick={() => setViewAll(!viewAll)}>
                {viewAll ? "Show Less" : `View All Events (${shown.length})`}
              </Button>
            )}
          </div>
        </div>
        <div className="calendar-event-grid gap-2.5">
          {visible.map((e) => (
            <Button
              key={e.id}
              variant="ghost"
              onClick={() => setDetails(e)}
              aria-label={`View event: ${e.title}`}
              className="h-auto min-w-0 justify-start gap-3 whitespace-normal rounded-[14px] border border-border bg-card p-3 text-left shadow-card hover:bg-primary-soft motion-reduce:transition-none"
            >
              <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-[10px] bg-primary-soft text-primary">
                <span className="text-sm font-bold leading-none">{e.start_date.slice(8)}</span>
                <span className="text-[8.5px] font-bold uppercase">
                  {new Date(e.start_date + "T00:00:00").toLocaleDateString("en-GB", {
                    month: "short",
                  })}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-[13px] font-bold text-ink">{e.title}</span>
                <span className="block text-[11px] text-muted-foreground">
                  {eventDate(e)} · {fmtTime(e.time)}
                </span>
                <span className="line-clamp-2 break-words text-[11px] text-muted-foreground">
                  {e.description}
                </span>
                <span
                  className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${catCls[e.category].pill}`}
                >
                  {e.category}
                </span>
              </span>
            </Button>
          ))}
        </div>
        {isPending && (
          <p role="status" className="py-6 text-center text-sm text-muted-foreground">
            Loading events…
          </p>
        )}
        {isError && (
          <div className="py-6 text-center">
            <p role="alert" className="text-sm text-expense">
              Events could not be loaded.
            </p>
            <Button variant="ghost" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        )}
        {!isPending && !isError && shown.length === 0 && (
          <div className="py-6 text-center">
            <CalendarDays className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
            <p className="text-[13px] text-muted-foreground">
              {sel ? "No events scheduled for this day." : `No events scheduled for ${monthLabel}.`}
            </p>
          </div>
        )}
      </div>
      {details && (
        <Sheet title="Event Details" onClose={() => setDetails(null)}>
          <h3 className="break-words text-lg font-bold text-ink">{details.title}</h3>
          <span
            className={`inline-block rounded-full px-2 py-1 text-xs ${catCls[details.category].pill}`}
          >
            {details.category}
          </span>
          <p className="flex items-start gap-2 text-sm text-ink">
            <CalendarDays className="h-4 w-4 shrink-0" />
            {eventDate(details)}
          </p>
          <p className="flex items-center gap-2 text-sm text-ink">
            <Clock className="h-4 w-4" />
            {fmtTime(details.time)}
          </p>
          {details.location && (
            <p className="flex items-start gap-2 break-words text-sm text-ink">
              <MapPin className="h-4 w-4 shrink-0" />
              {details.location}
            </p>
          )}
          <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
            {details.description || "No description."}
          </p>
          {(canEdit || isAdmin) && (
            <div className="flex gap-2 pt-2">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(details);
                    setDetails(null);
                  }}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[12px] bg-primary-soft text-[13px] font-bold text-primary"
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={async () => {
                    if (!window.confirm(`Delete "${details.title}"?`)) return;
                    setDeleting(true);
                    try {
                      await deleteCalendarEvent(details.id);
                      void client.invalidateQueries({ queryKey: ["calendar-events"] });
                      setDetails(null);
                      toast.success("Event deleted");
                    } catch {
                      toast.error("Could not delete event");
                    } finally {
                      setDeleting(false);
                    }
                  }}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[12px] bg-expense-soft text-[13px] font-bold text-expense disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  {deleting ? "Deleting…" : "Delete"}
                </button>
              )}
            </div>
          )}
        </Sheet>
      )}
      {adding && (
        <EventForm
          defaultDate={sel ?? today}
          onClose={() => setAdding(false)}
          onSave={(event) => {
            const savedMonth = calendarMonth(new Date(event.start_date + "T00:00:00"));
            const options = calendarQuery(savedMonth.y, savedMonth.m);
            client.setQueryData(options.queryKey, (previous: CalendarEvent[] | undefined) => [
              ...(previous ?? []).filter((e) => e.id !== event.id),
              event,
            ]);
            void client.invalidateQueries({ queryKey: ["calendar-events"] });
            setYm(savedMonth);
            setSel(event.start_date);
            setCat("All");
            setAdding(false);
            toast.success("Event saved successfully");
          }}
        />
      )}
      {editing && (
        <EventForm
          defaultDate={editing.start_date}
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={(event) => {
            const savedMonth = calendarMonth(new Date(event.start_date + "T00:00:00"));
            void client.invalidateQueries({ queryKey: ["calendar-events"] });
            setYm(savedMonth);
            setSel(event.start_date);
            setEditing(null);
            toast.success("Event updated successfully");
          }}
        />
      )}
    </>
  );
}
function EventForm({
  defaultDate,
  initial,
  onClose,
  onSave,
}: {
  defaultDate: string;
  initial?: CalendarEvent;
  onClose: () => void;
  onSave: (event: CalendarEvent) => void;
}) {
  const [f, setF] = useState<EventDraft>(
    initial
      ? {
          title: initial.title,
          start_date: initial.start_date,
          end_date: initial.end_date,
          time: initial.time,
          category: initial.category,
          description: initial.description,
          location: initial.location,
        }
      : {
          title: "",
          start_date: defaultDate,
          end_date: null,
          time: "",
          category: "Events",
          description: "",
          location: "",
        },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const submit = async () => {
    if (saving) return;
    const validation = validateEvent(f);
    if (validation) {
      setError(validation);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const saved = initial ? await updateCalendarEvent(initial.id, f) : await saveCalendarEvent(f);
      onSave(saved);
    } catch {
      setError("Event could not be saved. Please try again.");
      setSaving(false);
    }
  };
  return (
    <Sheet
      title={initial ? "Edit Event" : "Add Event"}
      onClose={() => {
        if (!saving) onClose();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="space-y-3"
      >
        <fieldset disabled={saving} className="space-y-3">
          <Field t="Event Name *">
            <input
              required
              maxLength={200}
              className={inputCls}
              autoFocus
              value={f.title}
              onChange={(e) => setF({ ...f, title: e.target.value })}
            />
          </Field>
          <Field t="Category">
            <select
              className={inputCls}
              value={f.category}
              onChange={(e) => setF({ ...f, category: e.target.value as EventCategory })}
            >
              {eventCategories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Field t="Start Date *">
              <input
                required
                type="date"
                className={inputCls}
                value={f.start_date}
                onChange={(e) => setF({ ...f, start_date: e.target.value })}
              />
            </Field>
            <Field t="End Date (optional)">
              <input
                type="date"
                min={f.start_date}
                className={inputCls}
                value={f.end_date ?? ""}
                onChange={(e) => setF({ ...f, end_date: e.target.value || null })}
              />
            </Field>
          </div>
          <Field t="Time">
            <input
              type="time"
              className={inputCls}
              value={f.time}
              onChange={(e) => setF({ ...f, time: e.target.value })}
            />
          </Field>
          <Field t="Description">
            <textarea
              className={`${inputCls} h-24 py-2`}
              value={f.description}
              onChange={(e) => setF({ ...f, description: e.target.value })}
            />
          </Field>
          <Field t="Location (optional)">
            <input
              className={inputCls}
              value={f.location}
              onChange={(e) => setF({ ...f, location: e.target.value })}
            />
          </Field>
        </fieldset>
        {error && (
          <p role="alert" className="text-sm text-expense">
            {error}
          </p>
        )}
        <PrimaryButton type="submit" disabled={saving} className="w-full">
          {saving ? "Saving…" : "Save Event"}
        </PrimaryButton>
      </form>
    </Sheet>
  );
}
