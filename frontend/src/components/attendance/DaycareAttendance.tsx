import { useState } from "react";
import type { Student } from "@/data/students";
import { inr, type DayType } from "@/data/fees";
import { Card, Field, PrimaryButton, Sheet, inputCls } from "@/components/shell/ui";
import { attendanceStudents } from "@/lib/attendance-classes";
import {
  careTimestamp,
  checkInCare,
  completeCare,
  correctCare,
  localCareTime,
  useCareData,
  type CareData,
  type CareVisit,
} from "@/lib/daycare-store";
import { reportToday } from "@/lib/report-period";

export function DaycareAttendance({ students, date }: { students: Student[]; date: string }) {
  const {
    data,
    update,
    settingsReady,
    settingsConfigured,
    settingsError,
    visitsReady,
    visitsError,
  } = useCareData();
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<CareVisit | null>(null);
  const [type, setType] = useState<DayType>("Weekday");
  const [snacks, setSnacks] = useState(false);
  const run = async (fn: (d: CareData) => CareData) => {
    const saved = await update(fn);
    setError(
      saved ? "" : "Unable to save attendance to the server. Check the error above and retry.",
    );
  };
  const kids = attendanceStudents(students, "Day Care");
  // Billing-only payments are not check-in/check-out attendance sessions.
  const rows = data.visits.filter((v) => !v.billingDetails && (v.date === date || !v.checkOut));
  return (
    <>
      {!settingsReady && (
        <p role="status" className="text-[12px] text-muted-foreground">
          Loading daycare rates from server…
        </p>
      )}
      {!visitsReady && (
        <p role="status" className="text-[12px] text-muted-foreground">
          Loading daycare attendance from server…
        </p>
      )}
      {visitsError && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-[12px] text-destructive">
          {visitsError}
        </p>
      )}
      {settingsReady && !settingsConfigured && (
        <p role="alert" className="rounded-lg bg-muted p-3 text-[12px] text-ink">
          Configure daycare rates in Fees → Daycare before recording chargeable attendance.
        </p>
      )}
      {settingsError && (
        <p role="alert" className="text-[12px] text-destructive">
          {settingsError}
        </p>
      )}
      <PrimaryButton
        disabled={
          !visitsReady ||
          Boolean(visitsError) ||
          !settingsReady ||
          !settingsConfigured ||
          Boolean(settingsError)
        }
        onClick={() => setAdding(true)}
      >
        Save Day Care Attendance
      </PrimaryButton>
      <div className="flex flex-wrap items-end gap-3">
        <Field t="Care type">
          <select
            className={inputCls}
            aria-label="Care type"
            value={type}
            onChange={(e) => setType(e.target.value as DayType)}
          >
            {["Weekday", "Saturday", "Holiday"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
        <label className="flex h-11 items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            checked={snacks}
            onChange={(e) => setSnacks(e.target.checked)}
            className="accent-primary"
          />
          Snacks
        </label>
      </div>
      {error && (
        <p role="alert" className="text-[13px] text-pending">
          {error}
        </p>
      )}
      <div className="grid grid-cols-3 gap-2">
        {[
          ["In Progress", rows.filter((v) => !v.checkOut).length],
          ["Completed", rows.filter((v) => v.checkOut).length],
          ["Hours", rows.reduce((n, v) => n + (v.hours ?? 0), 0).toFixed(2)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-daycare-soft py-2 text-center text-daycare">
            <p className="text-lg font-bold">{value}</p>
            <p className="text-[10px] font-semibold">{label}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {kids.map((s) => (
          <PrimaryButton
            key={s.id}
            variant="ghost"
            disabled={
              !visitsReady ||
              Boolean(visitsError) ||
              !settingsReady ||
              !settingsConfigured ||
              Boolean(settingsError) ||
              date !== reportToday() ||
              data.visits.some((v) => !v.billingDetails && v.studentId === s.id && !v.checkOut)
            }
            className="border border-border bg-card text-primary disabled:opacity-50"
            onClick={() => run((d) => checkInCare(d, s, new Date(), type, snacks))}
          >
            Check In · {s.name} · {s.id}
          </PrimaryButton>
        ))}
      </div>
      {!kids.length && (
        <p className="text-[13px] text-muted-foreground">
          No active daycare students in saved profiles.
        </p>
      )}
      <Card className="overflow-x-auto">
        <table
          aria-label="Day Care attendance"
          className="w-full min-w-[1100px] text-left text-[12px]"
        >
          <thead className="bg-muted text-muted-foreground">
            <tr>
              {[
                "Student Name",
                "Student ID",
                "Date",
                "Check-in Time",
                "Check-out Time",
                "Total Hours",
                "Rate",
                "Amount",
                "Billing Status",
                "Actions",
              ].map((h) => (
                <th key={h} className="px-3 py-2 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((v) => (
              <tr key={v.id} className="border-t border-border">
                <td className="px-3 py-2 font-semibold text-ink">{v.studentName}</td>
                <td className="px-3 py-2">{v.studentId}</td>
                <td className="px-3 py-2">{v.date}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  {localCareTime(v.checkIn).replace("T", " ")}
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  {v.checkOut ? localCareTime(v.checkOut).replace("T", " ") : "—"}
                </td>
                <td className="px-3 py-2">{v.hours?.toFixed(2) ?? "—"}</td>
                <td className="px-3 py-2">
                  {v.rate !== undefined
                    ? `${inr(v.rate)} / ${v.method === "Daily" ? "day" : "hour"}`
                    : "—"}
                </td>
                <td className="px-3 py-2">{v.amount === undefined ? "—" : inr(v.amount)}</td>
                <td className="px-3 py-2 font-semibold text-daycare">
                  {v.status === "Absent" ? "Absent" : v.checkOut ? v.billingStatus : "In Progress"}
                </td>
                <td className="px-3 py-2">
                  <div className="flex gap-1">
                    {!v.checkOut && (
                      <PrimaryButton
                        disabled={!settingsReady || !settingsConfigured || Boolean(settingsError)}
                        onClick={() => run((d) => completeCare(d, v.id))}
                      >
                        Check Out
                      </PrimaryButton>
                    )}
                    <PrimaryButton variant="ghost" onClick={() => setEditing(v)}>
                      Correct time
                    </PrimaryButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && (
          <p className="p-6 text-[13px] text-muted-foreground">
            No daycare attendance for this date.
          </p>
        )}
      </Card>
      {adding && (
        <SaveCareAttendance
          kids={kids}
          date={date}
          onClose={() => setAdding(false)}
          onSave={async (student, start, end, status) => {
            const saved = await update((d) => {
              const existing = d.visits.find(
                (v) => v.studentId === student.id && v.checkIn === start,
              );
              if (existing) return correctCare(d, existing.id, start, end, status);
              const next = checkInCare(d, student, new Date(start), type, snacks);
              const v = next.visits[next.visits.length - 1];
              if (!v) throw new Error("Unable to save attendance.");
              return correctCare(next, v.id, start, end, status);
            });
            if (saved) setAdding(false);
          }}
        />
      )}
      {editing && (
        <TimeCorrection
          visit={editing}
          onClose={() => setEditing(null)}
          onSave={async (start, end, status) => {
            const saved = await update((d) => correctCare(d, editing.id, start, end, status));
            if (saved) setEditing(null);
          }}
        />
      )}
    </>
  );
}
function TimeCorrection({
  visit,
  onClose,
  onSave,
}: {
  visit: CareVisit;
  onClose: () => void;
  onSave: (start: string, end: string | undefined, status: "Present" | "Absent") => Promise<void>;
}) {
  const [status, setStatus] = useState<"Present" | "Absent">(visit.status ?? "Present");
  const [start, setStart] = useState(localCareTime(visit.checkIn));
  const [end, setEnd] = useState(visit.checkOut ? localCareTime(visit.checkOut) : "");
  const [error, setError] = useState("");
  return (
    <Sheet title={`Correct time · ${visit.studentName}`} onClose={onClose}>
      <Field t="Attendance status">
        <select
          aria-label="Correct attendance status"
          className={inputCls}
          value={status}
          onChange={(e) => setStatus(e.target.value as "Present" | "Absent")}
        >
          <option>Present</option>
          <option>Absent</option>
        </select>
      </Field>
      <Field t="Check-in (India time)">
        <input
          type="datetime-local"
          aria-label="Correct check-in"
          className={inputCls}
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
      </Field>
      <Field t="Check-out (India time)">
        <input
          type="datetime-local"
          aria-label="Correct check-out"
          className={inputCls}
          value={end}
          onChange={(e) => setEnd(e.target.value)}
        />
      </Field>
      {error && (
        <p role="alert" className="text-[12px] text-pending">
          {error}
        </p>
      )}
      <PrimaryButton
        className="w-full"
        onClick={async () => {
          try {
            await onSave(careTimestamp(start), end ? careTimestamp(end) : undefined, status);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Invalid attendance time.");
          }
        }}
      >
        Save corrected times
      </PrimaryButton>
    </Sheet>
  );
}
function SaveCareAttendance({
  kids,
  date,
  onClose,
  onSave,
}: {
  kids: Student[];
  date: string;
  onClose: () => void;
  onSave: (
    student: Student,
    start: string,
    end: string | undefined,
    status: "Present" | "Absent",
  ) => Promise<void>;
}) {
  const [studentId, setStudentId] = useState(kids[0]?.id ?? "");
  const [status, setStatus] = useState<"Present" | "Absent">("Present");
  const [start, setStart] = useState(`${date}T08:30`);
  const [end, setEnd] = useState("");
  const [error, setError] = useState("");
  return (
    <Sheet title="Save Day Care Attendance" onClose={onClose}>
      <Field t="Student">
        <select
          aria-label="Daycare student"
          className={inputCls}
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
        >
          {kids.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} · {s.id}
            </option>
          ))}
        </select>
      </Field>
      <Field t="Attendance status">
        <select
          aria-label="Daycare attendance status"
          className={inputCls}
          value={status}
          onChange={(e) => setStatus(e.target.value as "Present" | "Absent")}
        >
          <option>Present</option>
          <option>Absent</option>
        </select>
      </Field>
      <Field t="Check-in (India time)">
        <input
          aria-label="Daycare check-in"
          type="datetime-local"
          className={inputCls}
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
      </Field>
      <Field t="Check-out (India time)">
        <input
          aria-label="Daycare check-out"
          type="datetime-local"
          className={inputCls}
          value={end}
          onChange={(e) => setEnd(e.target.value)}
        />
      </Field>
      {error && (
        <p role="alert" className="text-[12px] text-pending">
          {error}
        </p>
      )}
      <PrimaryButton
        className="w-full"
        onClick={async () => {
          try {
            const s = kids.find((v) => v.id === studentId);
            if (!s) throw new Error("Select a daycare student.");
            await onSave(s, careTimestamp(start), end ? careTimestamp(end) : undefined, status);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Unable to save attendance.");
          }
        }}
      >
        Save Attendance
      </PrimaryButton>
    </Sheet>
  );
}
