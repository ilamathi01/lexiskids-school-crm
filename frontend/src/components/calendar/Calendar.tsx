import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card, Chip, Field, PageHeader, PrimaryButton, Sheet, inputCls } from "@/components/shell/ui";

// Mock data layer — replace with database queries later.
export const eventCategories = ["Government holidays", "School holidays", "Special days", "Events", "PTM", "Workshops", "Celebrations", "Field trips"] as const;
type Cat = (typeof eventCategories)[number];
type CalEvent = { id: string; title: string; date: string; time: string; category: Cat; description: string };

const catCls: Record<Cat, { dot: string; pill: string }> = {
  "Government holidays": { dot: "bg-pending", pill: "bg-pending-soft text-pending" },
  "School holidays": { dot: "bg-expense", pill: "bg-expense-soft text-expense" },
  "Special days": { dot: "bg-activity", pill: "bg-activity-soft text-activity" },
  Events: { dot: "bg-primary", pill: "bg-primary-soft text-primary" },
  PTM: { dot: "bg-daycare", pill: "bg-daycare-soft text-daycare" },
  Workshops: { dot: "bg-primary", pill: "bg-primary-soft text-primary" },
  Celebrations: { dot: "bg-activity", pill: "bg-activity-soft text-activity" },
  "Field trips": { dot: "bg-income", pill: "bg-income-soft text-income" },
};

const initialEvents: CalEvent[] = [
  { id: "c1", title: "Gandhi Jayanti", date: "2026-10-02", time: "", category: "Government holidays", description: "School closed" },
  { id: "c2", title: "Navratri celebration", date: "2026-10-16", time: "10:00", category: "Celebrations", description: "Golu display & dandiya" },
  { id: "c3", title: "Vijayadashami", date: "2026-10-20", time: "", category: "Government holidays", description: "School closed" },
  { id: "c4", title: "Parent-Teacher Meeting", date: "2026-10-24", time: "09:30", category: "PTM", description: "Term 1 progress discussion" },
  { id: "c5", title: "Annual Day rehearsal", date: "2026-10-31", time: "14:00", category: "Events", description: "All classes" },
  { id: "c6", title: "Children's Day", date: "2026-11-14", time: "", category: "Special days", description: "Fun games & treats" },
  { id: "c7", title: "Diwali break", date: "2026-11-07", time: "", category: "School holidays", description: "7–10 Nov" },
  { id: "c8", title: "Phonics workshop for parents", date: "2026-10-28", time: "11:00", category: "Workshops", description: "Hall A" },
  { id: "c9", title: "Farm visit", date: "2026-11-21", time: "08:30", category: "Field trips", description: "UKG & Grade 1" },
];

const pad = (n: number) => String(n).padStart(2, "0");
const fmtTime = (t: string) => { if (!t) return "All day"; const [h = 0, m = 0] = t.split(":").map(Number); return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? "AM" : "PM"}`; };

export function CalendarModule() {
  const [events, setEvents] = useState(initialEvents);
  const [ym, setYm] = useState({ y: 2026, m: 9 });
  const [cat, setCat] = useState<Cat | "All">("All");
  const [sel, setSel] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const prefix = `${ym.y}-${pad(ym.m + 1)}`;
  const monthEvents = events.filter((e) => e.date.startsWith(prefix) && (cat === "All" || e.category === cat)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const shown = sel ? monthEvents.filter((e) => e.date === sel) : monthEvents;
  const first = new Date(ym.y, ym.m, 1).getDay();
  const days = new Date(ym.y, ym.m + 1, 0).getDate();
  const move = (d: number) => { const t = new Date(ym.y, ym.m + d, 1); setYm({ y: t.getFullYear(), m: t.getMonth() }); setSel(null); };

  return (
    <>
      <PageHeader title="Calendar" action={<PrimaryButton onClick={() => setAdding(true)}>+ Add Event</PrimaryButton>} />
      <div className="page-content space-y-3 pt-3">
        <div className="filter-strip flex gap-2 overflow-x-auto pb-1">
          {(["All", ...eventCategories] as const).map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}
        </div>
        <Card className="p-3">
          <div className="mb-2 flex items-center justify-between">
            <button onClick={() => move(-1)} aria-label="Previous month" className="grid h-11 w-11 place-items-center rounded-full text-ink"><ChevronLeft className="h-5 w-5" /></button>
            <p className="text-[14px] font-bold text-ink">{new Date(ym.y, ym.m).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p>
            <button onClick={() => move(1)} aria-label="Next month" className="grid h-11 w-11 place-items-center rounded-full text-ink"><ChevronRight className="h-5 w-5" /></button>
          </div>
          <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-muted-foreground">{["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="py-1">{d}</span>)}</div>
          <div className="grid grid-cols-7 gap-0.5">
            {Array.from({ length: first }, (_, i) => <span key={`b${i}`} />)}
            {Array.from({ length: days }, (_, i) => {
              const iso = `${prefix}-${pad(i + 1)}`;
              const evs = monthEvents.filter((e) => e.date === iso);
              const on = sel === iso;
              return (
                <button key={iso} onClick={() => setSel(on ? null : iso)} className={`flex h-11 flex-col items-center justify-center rounded-[10px] text-[12px] font-semibold ${on ? "bg-primary text-primary-foreground" : "text-ink"}`}>
                  {i + 1}
                  <span className="mt-0.5 flex h-1.5 gap-0.5">{evs.slice(0, 3).map((e) => <span key={e.id} className={`h-1.5 w-1.5 rounded-full ${on ? "bg-primary-foreground" : catCls[e.category].dot}`} />)}</span>
                </button>
              );
            })}
          </div>
        </Card>
        <p className="px-1 text-[13px] font-bold text-ink">{sel ? new Date(sel + "T00:00").toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short" }) : "This month"}</p>
        <div className="record-grid gap-2.5">
          {shown.map((e) => (
            <Card key={e.id} className="flex items-center gap-3 p-3">
              <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-[10px] bg-primary-soft text-primary">
                <span className="text-sm font-bold leading-none">{e.date.slice(8)}</span>
                <span className="text-[8.5px] font-bold uppercase">{new Date(e.date + "T00:00").toLocaleDateString("en-GB", { month: "short" })}</span>
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-bold text-ink">{e.title}</p>
                <p className="truncate text-[11px] text-muted-foreground">{fmtTime(e.time)}{e.description ? ` · ${e.description}` : ""}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${catCls[e.category].pill}`}>{e.category}</span>
            </Card>
          ))}
          {shown.length === 0 && <p className="py-6 text-center text-[13px] text-muted-foreground">No events.</p>}
        </div>
      </div>
      {adding && <EventForm defaultDate={sel ?? `${prefix}-01`} onClose={() => setAdding(false)} onSave={(e) => { setEvents([...events, e]); setAdding(false); }} />}
    </>
  );
}

function EventForm({ defaultDate, onClose, onSave }: { defaultDate: string; onClose: () => void; onSave: (e: CalEvent) => void }) {
  const [f, setF] = useState({ title: "", date: defaultDate, time: "", category: "Events" as Cat, description: "" });
  return (
    <Sheet title="Add Event" onClose={onClose}>
      <Field t="Title *"><input className={inputCls} autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field t="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field t="Time"><input type="time" className={inputCls} value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></Field>
      </div>
      <Field t="Category"><div className="flex flex-wrap gap-1.5">{eventCategories.map((c) => <Chip key={c} active={f.category === c} onClick={() => setF({ ...f, category: c })}>{c}</Chip>)}</div></Field>
      <Field t="Description"><input className={inputCls} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <PrimaryButton className={`w-full ${f.title.trim() ? "" : "opacity-50"}`} onClick={() => f.title.trim() && onSave({ ...f, id: `c${Date.now()}` })}>Save Event</PrimaryButton>
    </Sheet>
  );
}
