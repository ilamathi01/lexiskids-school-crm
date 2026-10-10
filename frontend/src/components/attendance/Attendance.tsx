import { useState } from "react";
import { BarChart3, ChevronRight, Check } from "lucide-react";
import { classes, initialStudents, type ClassName } from "@/data/students";
import { Avatar, Card, Chip, PageHeader, PrimaryButton } from "@/components/shell/ui";

const statuses = ["Present", "Absent", "Leave", "Late"] as const;
type Status = (typeof statuses)[number];
const styles: Record<Status, { on: string; text: string; soft: string }> = {
  Present: { on: "bg-income text-primary-foreground", text: "text-income", soft: "bg-income-soft" },
  Absent: { on: "bg-pending text-primary-foreground", text: "text-pending", soft: "bg-pending-soft" },
  Leave: { on: "bg-expense text-primary-foreground", text: "text-expense", soft: "bg-expense-soft" },
  Late: { on: "bg-activity text-primary-foreground", text: "text-activity", soft: "bg-activity-soft" },
};
const active = initialStudents.filter((s) => s.status === "Active");
const todayIso = () => new Date().toISOString().slice(0, 10);

export function AttendanceModule() {
  const [tab, setTab] = useState<"Class" | "Daycare">("Class");
  const [cls, setCls] = useState<ClassName | null>(null);

  if (cls) return <MarkAttendance cls={cls} onBack={() => setCls(null)} />;

  return (
    <>
      <PageHeader title="Attendance" />
      <div className="space-y-3 px-4 pt-3">
        <div className="grid grid-cols-2 rounded-[12px] bg-muted p-1">
          {(["Class", "Daycare"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`h-10 rounded-[10px] text-[13px] font-bold ${tab === t ? "bg-card text-primary shadow-card" : "text-muted-foreground"}`}>{t === "Class" ? "Class attendance" : "Daycare"}</button>
          ))}
        </div>
        {tab === "Class" ? (
          <>
            <p className="px-1 text-[13px] font-bold text-ink">Select class</p>
            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
              {classes.map((c) => {
                const n = active.filter((s) => s.className === c).length;
                return (
                  <button key={c} onClick={() => setCls(c)} className="text-left">
                    <Card className="flex min-h-[62px] items-center justify-between px-3.5 py-3">
                      <div><p className="text-[13px] font-bold text-ink">{c}</p><p className="text-[11px] text-muted-foreground">{n} students</p></div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </Card>
                  </button>
                );
              })}
            </div>
          </>
        ) : <DaycareAttendance />}
        <p className="px-1 pt-2 text-[13px] font-bold text-ink">Reports</p>
        <div className="grid gap-2.5 md:grid-cols-2">
          {["Monthly Report", "Class-wise Report"].map((r) => (
            <Card key={r} className="flex min-h-[60px] items-center gap-3 px-3.5 py-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-primary-soft text-primary"><BarChart3 className="h-[18px] w-[18px]" /></span>
              <div className="flex-1"><p className="text-[13px] font-bold text-ink">{r}</p><p className="text-[11px] text-muted-foreground">Coming soon</p></div>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}

function MarkAttendance({ cls, onBack }: { cls: ClassName; onBack: () => void }) {
  const list = active.filter((s) => s.className === cls);
  const [date, setDate] = useState(todayIso());
  const [marks, setMarks] = useState<Record<string, Status>>(() => Object.fromEntries(list.map((s) => [s.id, "Present"])));
  const [saved, setSaved] = useState(false);
  const set = (id: string, st: Status) => { setMarks({ ...marks, [id]: st }); setSaved(false); };
  const totals = statuses.map((st) => [st, Object.values(marks).filter((m) => m === st).length] as const);

  return (
    <>
      <PageHeader title={cls} onBack={onBack}
        action={<input type="date" value={date} onChange={(e) => { setDate(e.target.value); setSaved(false); }} aria-label="Attendance date" className="h-9 rounded-full bg-primary-soft px-3 text-[11px] font-semibold text-primary outline-none" />} />
      <div className="space-y-3 px-4 pb-20 pt-3">
        <div className="grid grid-cols-4 gap-2">
          {totals.map(([st, n]) => (
            <div key={st} className={`rounded-[12px] py-2 text-center ${styles[st].soft}`}>
              <p className={`text-lg font-bold ${styles[st].text}`}>{n}</p>
              <p className={`text-[10px] font-semibold ${styles[st].text}`}>{st}</p>
            </div>
          ))}
        </div>
        <button onClick={() => { setMarks(Object.fromEntries(list.map((s) => [s.id, "Present"]))); setSaved(false); }}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-[12px] border border-income bg-income-soft text-[13px] font-bold text-income">
          <Check className="h-4 w-4" /> Mark All Present
        </button>
        {list.map((s) => (
          <Card key={s.id} className="p-3">
            <div className="mb-2 flex items-center gap-3">
              <Avatar name={s.name} size={36} />
              <p className="min-w-0 flex-1 truncate text-[13px] font-bold text-ink">{s.name}</p>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {statuses.map((st) => (
                <button key={st} onClick={() => set(s.id, st)} aria-pressed={marks[s.id] === st}
                  className={`h-11 rounded-[10px] text-[11.5px] font-bold ${marks[s.id] === st ? styles[st].on : "bg-muted text-muted-foreground"}`}>{st}</button>
              ))}
            </div>
          </Card>
        ))}
        {list.length === 0 && <p className="py-8 text-center text-[13px] text-muted-foreground">No active students in this class.</p>}
      </div>
      <div className="fixed inset-x-0 bottom-[60px] z-10 border-t border-border bg-card p-3 md:bottom-0 md:pl-[252px]">
        <PrimaryButton onClick={() => setSaved(true)} className="w-full md:mx-auto md:block md:max-w-md">
          {saved ? "✓ Attendance saved" : "Save Attendance"}
        </PrimaryButton>
      </div>
    </>
  );
}

const daycareRows = [
  { name: "Aarav Kumar", in: "08:30 AM", out: "05:30 PM", status: "Present" },
  { name: "Ananya Reddy", in: "08:45 AM", out: "—", status: "Checked in" },
  { name: "Kabir Patel", in: "09:10 AM", out: "04:15 PM", status: "Present" },
  { name: "Meera Nair", in: "—", out: "—", status: "Absent" },
  { name: "Dev Menon", in: "08:20 AM", out: "—", status: "Checked in" },
];

function DaycareAttendance() {
  return (
    <div className="grid gap-2.5 md:grid-cols-2">
      {daycareRows.map((r) => (
        <Card key={r.name} className="p-3">
          <div className="flex items-center gap-3">
            <Avatar name={r.name} size={36} />
            <p className="min-w-0 flex-1 truncate text-[13px] font-bold text-ink">{r.name}</p>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${r.status === "Absent" ? "bg-pending-soft text-pending" : r.status === "Present" ? "bg-income-soft text-income" : "bg-daycare-soft text-daycare"}`}>{r.status}</span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-[10px] bg-muted px-3 py-2"><p className="text-muted-foreground">Check-in</p><p className="font-bold text-ink">{r.in}</p></div>
            <div className="rounded-[10px] bg-muted px-3 py-2"><p className="text-muted-foreground">Check-out</p><p className="font-bold text-ink">{r.out}</p></div>
          </div>
        </Card>
      ))}
    </div>
  );
}
