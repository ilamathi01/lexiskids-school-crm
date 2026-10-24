import { useEffect, useState } from "react";
import { AddStudent } from "@/components/students/Students";
import type { Student } from "@/data/students";
import { inr, type DayType } from "@/data/fees";
import { Card, Field, PrimaryButton, inputCls } from "@/components/shell/ui";
import { attendanceStudents } from "@/lib/attendance-classes";
import {
  checkInCare,
  completeCare,
  correctCare,
  localCareTime,
  useCareData,
  type CareData,
  type CareVisit,
} from "@/lib/daycare-store";
import { reportToday } from "@/lib/report-period";
import { loadStudents, saveStudents } from "@/lib/student-store";

export function DaycareAttendance({ students, date }: { students: Student[]; date: string }) {
  const { data, update } = useCareData();
  const [studentRecords, setStudentRecords] = useState<Student[]>(students);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<CareVisit | null>(null);
  const [type, setType] = useState<DayType>("Weekday");
  const [snacks, setSnacks] = useState(false);

  useEffect(() => { setStudentRecords(loadStudents()); }, [students]);

  const run = (fn: (d: CareData) => CareData) => {
    try { update(fn); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to save attendance."); }
  };

  const kids = attendanceStudents(studentRecords, "Day Care");
  const rows = data.visits.filter((v) => v.date === date || !v.checkOut);

  const handleAddStudent = (student: Student) => {
    try {
      const latest = loadStudents();
      if (latest.some((s) => s.id === student.id)) {
        throw new Error("This Student ID already exists. Please try saving again.");
      }
      const next = [...latest, { ...student, daycare: true }];
      saveStudents(next);
      setStudentRecords(next);
      setAdding(false);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to add student.");
    }
  };

  const handleEditSave = (start: string, end: string | undefined, status: "Present" | "Absent") => {
    if (!editing) return;
    try {
      update((d) => correctCare(d, editing.id, start, end, status));
      setEditing(null);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to correct attendance time.");
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <PrimaryButton onClick={() => setAdding(true)}>+ Add Student</PrimaryButton>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <Field t="Care type">
          <select className={inputCls} aria-label="Care type" value={type}
            onChange={(e) => setType(e.target.value as DayType)}>
            {(["Weekday", "Saturday", "Holiday"] as const).map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>
        <label className="flex h-11 items-center gap-2 text-[13px]">
          <input type="checkbox" checked={snacks} onChange={(e) => setSnacks(e.target.checked)} className="accent-primary" />
          Snacks
        </label>
      </div>

      {error && <p role="alert" className="text-[13px] text-pending">{error}</p>}

      <div className="grid grid-cols-3 gap-2">
        {[
          ["In Progress", rows.filter((v) => !v.checkOut).length],
          ["Completed", rows.filter((v) => !!v.checkOut).length],
          ["Hours", rows.reduce((n, v) => n + (v.hours ?? 0), 0).toFixed(2)],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-lg bg-daycare-soft py-2 text-center text-daycare">
            <p className="text-lg font-bold">{value}</p><p className="text-[10px] font-semibold">{label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {kids.map((s) => (
          <PrimaryButton key={s.id} variant="ghost"
            disabled={date !== reportToday() || data.visits.some((v) => v.studentId === s.id && !v.checkOut)}
            className="border border-border bg-card text-primary disabled:opacity-50"
            onClick={() => run((d) => checkInCare(d, s, new Date(), type, snacks))}>
            {s.name}
          </PrimaryButton>
        ))}
      </div>
      {!kids.length && <p className="text-[13px] text-muted-foreground">No active daycare students in saved profiles.</p>}

      <Card className="overflow-x-auto">
        <table aria-label="Day Care attendance" className="w-full min-w-[1100px] text-left text-[12px]">
          <thead className="bg-muted text-muted-foreground"><tr>
            {["Student Name", "Student ID", "Date", "Check-in Time", "Check-out Time", "Total Hours", "Rate", "Amount", "Billing Status", "Actions"].map((h) =>
              <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}
          </tr></thead>
          <tbody>
            {rows.map((v) => (
              <tr key={v.id} className="border-t border-border">
                <td className="px-3 py-2 font-semibold text-ink">{v.studentName}</td>
                <td className="px-3 py-2">{v.studentId}</td><td className="px-3 py-2">{v.date}</td>
                <td className="whitespace-nowrap px-3 py-2">{localCareTime(v.checkIn).replace("T", " ")}</td>
                <td className="whitespace-nowrap px-3 py-2">{v.checkOut ? localCareTime(v.checkOut).replace("T", " ") : "—"}</td>
                <td className="px-3 py-2">{v.hours?.toFixed(2) ?? "—"}</td>
                <td className="px-3 py-2">{v.rate !== undefined ? `${inr(v.rate)} / ${v.method === "Daily" ? "day" : "hour"}` : "—"}</td>
                <td className="px-3 py-2">{v.amount === undefined ? "—" : inr(v.amount)}</td>
                <td className="px-3 py-2 font-semibold text-daycare">{v.status === "Absent" ? "Absent" : v.checkOut ? v.billingStatus : "In Progress"}</td>
                <td className="px-3 py-2"><div className="flex gap-1">
                  {!v.checkOut && <PrimaryButton onClick={() => run((d) => completeCare(d, v.id))}>Check Out</PrimaryButton>}
                  <button type="button" className="rounded-lg px-3 py-2 text-sm text-primary hover:bg-muted"
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setError(""); setEditing(v); }}>
                    Edit Time
                  </button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-6 text-[13px] text-muted-foreground">No daycare attendance for this date.</p>}
      </Card>

      {adding && <AddStudent daycare onClose={() => setAdding(false)} onSave={handleAddStudent} />}

      {editing && <TimeCorrection key={editing.id} visit={editing} onClose={() => setEditing(null)} onSave={handleEditSave} />}
    </>
  );
}

function TimeCorrection({
  visit, onClose, onSave,
}: {
  visit: CareVisit;
  onClose: () => void;
  onSave: (start: string, end: string | undefined, status: "Present" | "Absent") => void;
}) {
  const toLocalInput = (value?: string) => {
    if (!value) return "";
    const d = new Date(value);
    if (!Number.isFinite(d.getTime())) return "";
    return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  };
  const [start, setStart] = useState(toLocalInput(visit.checkIn));
  const [end, setEnd] = useState(toLocalInput(visit.checkOut));
  const [status, setStatus] = useState<"Present" | "Absent">(visit.status === "Absent" ? "Absent" : "Present");
  const [formError, setFormError] = useState("");

  const submit = () => {
    if (!start) { setFormError("Please select a check-in date and time."); return; }
    if (end && new Date(end).getTime() <= new Date(start).getTime()) {
      setFormError("Check-out time must be after check-in time."); return;
    }
    onSave(new Date(start).toISOString(), end ? new Date(end).toISOString() : undefined, status);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      role="dialog" aria-modal="true" aria-labelledby="daycare-edit-time-title"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xl">
        <div className="flex items-center justify-between gap-3">
          <div><h2 id="daycare-edit-time-title" className="text-base font-bold text-ink">Edit Attendance Time</h2>
            <p className="text-sm text-muted-foreground">{visit.studentName}</p></div>
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-sm hover:bg-muted">Close</button>
        </div>
        <label className="block space-y-1 text-sm"><span className="font-medium text-ink">Check-in date &amp; time</span>
          <input type="datetime-local" className={inputCls} value={start} onChange={(e) => setStart(e.target.value)} required />
        </label>
        <label className="block space-y-1 text-sm"><span className="font-medium text-ink">Check-out date &amp; time</span>
          <input type="datetime-local" className={inputCls} value={end} onChange={(e) => setEnd(e.target.value)} />
          <span className="text-xs text-muted-foreground">Leave empty if the child has not checked out yet.</span>
        </label>
        <label className="block space-y-1 text-sm"><span className="font-medium text-ink">Attendance status</span>
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as "Present" | "Absent")}>
            <option value="Present">Present</option><option value="Absent">Absent</option>
          </select>
        </label>
        {formError && <p role="alert" className="text-sm text-pending">{formError}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm">Cancel</button>
          <button type="button" onClick={submit} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Save Changes</button>
        </div>
      </div>
    </div>
  );
}
