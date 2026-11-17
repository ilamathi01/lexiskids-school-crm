import { useEffect, useState } from "react";
import { BarChart3, Check, ChevronRight } from "lucide-react";
import { classes, type ClassName, type Student } from "@/data/students";
import { Card, PageHeader, PrimaryButton } from "@/components/shell/ui";
import { reportToday } from "@/lib/report-period";
import { loadAttendance, saveClassAttendance, type AttendanceStatus, type AttendanceRecord } from "@/lib/attendance-store";
import { ClassAttendanceReport, MonthlyAttendanceReport } from "./AttendanceReports";
import { DaycareAttendance } from "./DaycareAttendance";
import { loadStudents } from "@/lib/student-store";

const statuses = ["Present", "Absent", "Leave", "Late"] as const;
type Status = (typeof statuses)[number];
const styles: Record<Status, { text: string; soft: string }> = {
  Present: { text: "text-income", soft: "bg-income-soft" },
  Absent: { text: "text-pending", soft: "bg-pending-soft" },
  Leave: { text: "text-expense", soft: "bg-expense-soft" },
  Late: { text: "text-activity", soft: "bg-activity-soft" },
};
const todayIso = () => reportToday();

export function AttendanceModule() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [careDate, setCareDate] = useState(todayIso());
  const [tab, setTab] = useState<"Class" | "Daycare">("Class");
  const [cls, setCls] = useState<ClassName | null>(null);
  const [report, setReport] = useState<"monthly" | "class" | null>(null);

  useEffect(() => {
    let active = true;
    loadStudents()
      .then((rows) => { if (active) setStudents(rows); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load students."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (report === "monthly") return <MonthlyAttendanceReport onBack={() => setReport(null)} />;
  if (report === "class") return <ClassAttendanceReport onBack={() => setReport(null)} />;
  if (cls) return <MarkAttendance cls={cls} students={students.filter((student) => student.status === "Active" && student.className === cls)} onBack={() => setCls(null)} />;

  return <>
    <PageHeader title="Attendance" />
    <div className="page-content space-y-3 pt-3">
      {error && <p role="alert" className="rounded-lg bg-pending-soft p-3 text-sm text-pending">{error}</p>}
      <div className="grid grid-cols-2 rounded-[12px] bg-muted p-1">
        {(["Class", "Daycare"] as const).map((item) => <button key={item} type="button" onClick={() => setTab(item)} className={`h-11 rounded-[10px] text-[13px] font-bold ${tab === item ? "bg-card text-primary shadow-card" : "text-muted-foreground"}`}>{item}</button>)}
      </div>
      {tab === "Class" ? <>
        <p className="px-1 text-[13px] font-bold text-ink">Select class</p>
        {loading ? <p className="p-4 text-sm text-muted-foreground">Loading students…</p> : <div className="class-grid gap-2.5">
          {classes.map((className) => {
            const count = students.filter((student) => student.status === "Active" && student.className === className).length;
            return <button key={className} type="button" onClick={() => setCls(className)} className="text-left"><Card className="flex min-h-[62px] items-center justify-between px-3.5 py-3"><div><p className="text-[13px] font-bold text-ink">{className}</p><p className="text-[11px] text-muted-foreground">{count} students</p></div><ChevronRight className="h-4 w-4 text-muted-foreground" /></Card></button>;
          })}
        </div>}
      </> : <>
        <input type="date" aria-label="Daycare attendance date" max={todayIso()} value={careDate} onChange={(event) => setCareDate(event.target.value)} className="h-11 rounded-lg border border-border px-3" />
        <DaycareAttendance students={students} date={careDate} />
      </>}
      <p className="px-1 pt-2 text-[13px] font-bold text-ink">Reports</p>
      <div className="record-grid gap-2.5">{([ ["monthly", "Monthly Report", "Month-wise attendance for all classes"], ["class", "Class-wise Report", "Per-student totals for one class"] ] as const).map(([id, title, subtitle]) => <button key={id} type="button" onClick={() => setReport(id)} className="block w-full text-left"><Card className="flex items-center gap-3 p-3"><span className="grid h-10 w-10 place-items-center rounded-[10px] bg-primary-soft text-primary"><BarChart3 className="h-[18px] w-[18px]" /></span><span className="flex-1"><span className="block text-[13px] font-bold">{title}</span><span className="text-[11px] text-muted-foreground">{subtitle}</span></span><ChevronRight className="h-4 w-4 text-muted-foreground" /></Card></button>)}</div>
    </div>
  </>;
}

function MarkAttendance({ cls, students, onBack }: { cls: ClassName; students: Student[]; onBack: () => void }) {
  const [date, setDate] = useState(todayIso());
  const [marks, setMarks] = useState<Record<string, Status>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadAttendance().then((rows) => {
      if (!active) return;
      const existing = rows.filter((row) => row.date === date && row.className === cls);
      const nextMarks: Record<string, Status> = Object.fromEntries(students.map((student) => [student.id, "Present"]));
      const nextRemarks: Record<string, string> = {};
      existing.forEach((row) => {
        if (students.some((student) => student.id === row.studentId)) {
          nextMarks[row.studentId] = row.status;
          if (row.remarks) nextRemarks[row.studentId] = row.remarks;
        }
      });
      setMarks(nextMarks);
      setRemarks(nextRemarks);
      setError("");
    }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load saved attendance."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [date, cls, students]);

  const totals = statuses.map((status) => [status, Object.values(marks).filter((mark) => mark === status).length] as const);
  const updateMark = (id: string, status: Status) => { setMarks((previous) => ({ ...previous, [id]: status })); setSaved(false); };
  const save = async () => {
    setSaving(true); setError("");
    try {
      const records: AttendanceRecord[] = students.map((student) => ({ date, studentId: student.id, studentName: student.name, className: cls, status: marks[student.id] ?? "Present", remarks: remarks[student.id] ?? "" }));
      await saveClassAttendance(date, cls, records);
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save attendance.");
    } finally { setSaving(false); }
  };

  return <>
    <PageHeader title={`${cls} · Attendance`} onBack={onBack} action={<input type="date" value={date} onChange={(event) => { setDate(event.target.value); setSaved(false); }} aria-label="Attendance date" className="h-10 max-w-36 rounded-full bg-primary-soft px-2 text-xs" />} />
    <div className="page-content space-y-3 pt-3">
      {error && <p role="alert" className="rounded-lg bg-pending-soft p-3 text-sm text-pending">{error}</p>}
      <div className="grid grid-cols-4 gap-2">{totals.map(([status, count]) => <div key={status} className={`rounded-[12px] py-2 text-center ${styles[status].soft}`}><p className={`text-lg font-bold ${styles[status].text}`}>{count}</p><p className={`text-[10px] font-semibold ${styles[status].text}`}>{status}</p></div>)}</div>
      <div className="sticky top-14 z-[1] flex flex-wrap gap-2 rounded-xl bg-background/95 py-2">
        <PrimaryButton onClick={() => { setMarks(Object.fromEntries(students.map((student) => [student.id, "Present"]))); setSaved(false); }}>Mark all present</PrimaryButton>
        <PrimaryButton variant="ghost" className="border border-border bg-card" onClick={() => { setMarks(Object.fromEntries(students.map((student) => [student.id, "Present"]))); setRemarks({}); setSaved(false); }}>Reset</PrimaryButton>
        <PrimaryButton disabled={saving || loading || students.length === 0} onClick={() => void save()}>{saving ? "Saving…" : saved ? "✓ Attendance saved" : "Save attendance"}</PrimaryButton>
      </div>
      {loading && <p className="text-sm text-muted-foreground">Loading saved register…</p>}
      <div className="space-y-2">{students.map((student) => <Card key={student.id} className="space-y-3 p-3"><div className="flex items-center justify-between gap-2"><div className="min-w-0"><p className="truncate text-sm font-bold text-ink">{student.name}</p><p className="text-xs text-muted-foreground">{student.id} · {cls}</p></div><select aria-label={`${student.name} attendance`} value={marks[student.id] ?? "Present"} onChange={(event) => updateMark(student.id, event.target.value as AttendanceStatus)} className="h-11 min-w-32 rounded-lg border border-border bg-card px-2 text-sm">{statuses.map((status) => <option key={status}>{status}</option>)}</select></div><input value={remarks[student.id] ?? ""} onChange={(event) => { setRemarks((previous) => ({ ...previous, [student.id]: event.target.value })); setSaved(false); }} placeholder="Add note (optional)" aria-label={`${student.name} note`} className="h-11 w-full rounded-lg border border-border px-3 text-sm" /></Card>)}
        {!students.length && !loading && <Card className="p-6 text-center text-sm text-muted-foreground">No active students in this class.</Card>}
      </div>
      {students.length > 0 && <button type="button" onClick={() => void save()} disabled={saving || loading} className="fixed bottom-20 right-4 z-10 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-5 font-bold text-primary-foreground shadow-lg md:static"><Check className="h-4 w-4" />{saving ? "Saving…" : "Save register"}</button>}
    </div>
  </>;
}
