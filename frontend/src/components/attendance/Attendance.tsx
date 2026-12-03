import { useEffect, useRef, useState } from "react";
import { BarChart3, Check, ChevronRight } from "lucide-react";

import { classes, type ClassName, type Student } from "@/data/students";

import { Card, ConfirmDialog, PageHeader, PrimaryButton } from "@/components/shell/ui";

import { reportToday } from "@/lib/report-period";

import {
  loadAttendance,
  saveClassAttendance,
  type AttendanceRecord,
  type AttendanceStatus,
} from "@/lib/attendance-store";

import { ClassAttendanceReport, MonthlyAttendanceReport } from "./AttendanceReports";

import { DaycareMonthlyReport } from "./DaycareMonthlyReport";
import { DaycareAttendance } from "./DaycareAttendance";
import { loadStudents } from "@/lib/student-store";

const statuses = ["Present", "Absent", "Leave", "Late"] as const;

type Status = (typeof statuses)[number];

type ReportType = "monthly" | "class" | "daycare" | null;

const styles: Record<Status, { text: string; soft: string }> = {
  Present: {
    text: "text-income",
    soft: "bg-income-soft",
  },
  Absent: {
    text: "text-pending",
    soft: "bg-pending-soft",
  },
  Leave: {
    text: "text-expense",
    soft: "bg-expense-soft",
  },
  Late: {
    text: "text-activity",
    soft: "bg-activity-soft",
  },
};

const todayIso = () => reportToday();

export function AttendanceModule() {
  const [students, setStudents] = useState<Student[]>([]);
  const [careDate, setCareDate] = useState(todayIso());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [tab, setTab] = useState<"Class" | "Daycare">("Class");
  const [cls, setCls] = useState<ClassName | null>(null);
  const [report, setReport] = useState<ReportType>(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchStudents() {
      try {
        setLoading(true);
        setError("");

        const rows = await loadStudents();

        if (isMounted) {
          setStudents(rows);
        }
      } catch (cause: unknown) {
        if (isMounted) {
          setError(cause instanceof Error ? cause.message : "Unable to load students.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void fetchStudents();

    return () => {
      isMounted = false;
    };
  }, []);

  if (report === "daycare") {
    return <DaycareMonthlyReport onBack={() => setReport(null)} />;
  }

  if (report === "monthly") {
    return <MonthlyAttendanceReport onBack={() => setReport(null)} />;
  }

  if (report === "class") {
    return <ClassAttendanceReport onBack={() => setReport(null)} />;
  }

  if (cls) {
    const classStudents = students.filter(
      (student) => student.status === "Active" && student.className === cls,
    );

    return <MarkAttendance cls={cls} students={classStudents} onBack={() => setCls(null)} />;
  }

  return (
    <>
      <PageHeader title="Attendance" />

      <div className="page-content space-y-3 pt-3">
        {error && (
          <p role="alert" className="rounded-lg bg-pending-soft p-3 text-sm text-pending">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 rounded-[12px] bg-muted p-1">
          {(["Class", "Daycare"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`h-10 rounded-[10px] text-[13px] font-bold ${
                tab === item ? "bg-card text-primary shadow-card" : "text-muted-foreground"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {tab === "Class" ? (
          <>
            <p className="px-1 text-[13px] font-bold text-ink">Select class</p>

            {loading ? (
              <p className="p-4 text-sm text-muted-foreground">Loading students…</p>
            ) : (
              <div className="class-grid gap-2.5">
                {classes.map((className) => {
                  const count = students.filter(
                    (student) => student.status === "Active" && student.className === className,
                  ).length;

                  return (
                    <button
                      key={className}
                      type="button"
                      onClick={() => setCls(className)}
                      className="text-left"
                    >
                      <Card className="flex min-h-[62px] items-center justify-between px-3.5 py-3">
                        <div>
                          <p className="text-[13px] font-bold text-ink">{className}</p>

                          <p className="text-[11px] text-muted-foreground">{count} students</p>
                        </div>

                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </Card>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <>
            <input
              type="date"
              aria-label="Daycare attendance date"
              max={todayIso()}
              value={careDate}
              onChange={(event) => setCareDate(event.target.value)}
              className="h-9 rounded-lg border border-border px-3"
            />

            <DaycareAttendance students={students} date={careDate} />
          </>
        )}

        <p className="px-1 pt-2 text-[13px] font-bold text-ink">Reports</p>

        <div className="record-grid gap-2.5">
          {tab === "Class" ? (
            (
              [
                ["monthly", "Monthly Report", "Month-wise attendance for all classes"],
                ["class", "Class-wise Report", "Per-student totals for one class"],
              ] as const
            ).map(([id, title, subtitle]) => (
              <button
                key={id}
                type="button"
                onClick={() => setReport(id)}
                className="block w-full cursor-pointer rounded-[14px] text-left transition-shadow hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Card className="flex min-h-[60px] items-center gap-3 px-3.5 py-2.5">
                  <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-primary-soft text-primary">
                    <BarChart3 className="h-[18px] w-[18px]" />
                  </span>

                  <div className="flex-1">
                    <p className="text-[13px] font-bold text-ink">{title}</p>

                    <p className="text-[11px] text-muted-foreground">{subtitle}</p>
                  </div>

                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </Card>
              </button>
            ))
          ) : (
            <button
              type="button"
              onClick={() => setReport("daycare")}
              className="block w-full cursor-pointer rounded-[14px] text-left transition-shadow hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Card className="flex min-h-[60px] items-center gap-3 px-3.5 py-2.5">
                <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-primary-soft text-primary">
                  <BarChart3 className="h-[18px] w-[18px]" />
                </span>

                <div className="flex-1">
                  <p className="text-[13px] font-bold text-ink">Daycare Monthly Report</p>

                  <p className="text-[11px] text-muted-foreground">
                    Month-wise daycare sessions, hours and fees
                  </p>
                </div>

                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </Card>
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function MarkAttendance({
  cls,
  students,
  onBack,
}: {
  cls: ClassName;
  students: Student[];
  onBack: () => void;
}) {
  const [date, setDate] = useState(todayIso());
  const [records, setRecords] = useState<Record<string, Status>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});

  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchAttendance() {
      try {
        setLoading(true);
        setLoadError("");

        const attendanceRows = await loadAttendance();

        if (!isMounted) {
          return;
        }

        const nextRecords: Record<string, Status> = Object.fromEntries(
          students.map((student) => [student.id, "Present"]),
        );

        const nextRemarks: Record<string, string> = {};

        attendanceRows
          .filter((row) => row.date === date && row.className === cls)
          .forEach((row) => {
            if (students.some((student) => student.id === row.studentId)) {
              nextRecords[row.studentId] = row.status;

              if (row.remarks) {
                nextRemarks[row.studentId] = row.remarks;
              }
            }
          });

        setRecords(nextRecords);
        setRemarks(nextRemarks);
      } catch (cause: unknown) {
        if (isMounted) {
          setLoadError(cause instanceof Error ? cause.message : "Unable to load saved attendance.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void fetchAttendance();

    return () => {
      isMounted = false;
    };
  }, [cls, date, students, retry]);

  const totals = statuses.map(
    (status) =>
      [status, Object.values(records).filter((value) => value === status).length] as const,
  );

  const updateMark = (studentId: string, status: Status) => {
    setRecords((previous) => ({
      ...previous,
      [studentId]: status,
    }));

    setSaved(false);
    setDirty(true);
  };

  const markAllPresent = () => {
    setRecords(Object.fromEntries(students.map((student) => [student.id, "Present"])));

    setSaved(false);
    setDirty(true);
  };

  const resetAttendance = () => {
    markAllPresent();
    setRemarks({});
  };

  const save = async () => {
    if (savingRef.current || loading || loadError || students.length === 0) return;
    savingRef.current = true;
    setSaving(true);
    setError("");

    try {
      const attendanceRows: AttendanceRecord[] = students.map((student) => ({
        date,
        studentId: student.id,
        studentName: student.name,
        className: cls,
        status: records[student.id] ?? "Present",
        remarks: remarks[student.id] ?? "",
      }));

      await saveClassAttendance(date, cls, attendanceRows);

      setSaved(true);
      setDirty(false);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Unable to save attendance.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title={`${cls} · Attendance sheet`}
        onBack={() => {
          if (savingRef.current) return;
          if (dirty) setPendingNavigation("back");
          else onBack();
        }}
        action={
          <input
            type="date"
            value={date}
            disabled={saving || loading}
            onChange={(event) => {
              if (!event.target.value) return;
              if (dirty) setPendingNavigation(event.target.value);
              else {
                setDate(event.target.value);
                setSaved(false);
              }
            }}
            aria-label="Attendance date"
            className="h-9 rounded-full bg-primary-soft px-3 text-[12px]"
          />
        }
      />

      <div className="page-content space-y-3 pt-3">
        {loadError && (
          <p role="alert" className="rounded-lg bg-pending-soft p-3 text-sm text-pending">
            {loadError}{" "}
            <button type="button" onClick={() => setRetry((current) => current + 1)}>
              Retry
            </button>
          </p>
        )}
        {dirty && (
          <p
            role="status"
            className="rounded-lg bg-pending-soft px-3 py-2 text-sm font-semibold text-pending"
          >
            Unsaved attendance changes
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-lg bg-pending-soft p-3 text-sm text-pending">
            {error}
          </p>
        )}

        <div className="grid grid-cols-4 gap-2">
          {totals.map(([status, count]) => (
            <div key={status} className={`rounded-[12px] py-2 text-center ${styles[status].soft}`}>
              <p className={`text-lg font-bold ${styles[status].text}`}>{count}</p>

              <p className={`text-[10px] font-semibold ${styles[status].text}`}>{status}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={markAllPresent}
            disabled={loading || saving || !!loadError}
            className="flex h-10 items-center justify-center gap-2 rounded-[10px] border border-income bg-income-soft px-4 text-[13px] font-bold text-income disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            Mark all present
          </button>

          <button
            type="button"
            onClick={resetAttendance}
            disabled={loading || saving || !!loadError}
            className="flex h-10 items-center justify-center rounded-[10px] border border-border bg-card px-4 text-[13px] font-bold text-ink disabled:opacity-50"
          >
            Reset
          </button>

          <PrimaryButton
            onClick={() => void save()}
            disabled={saving || loading || !!loadError || students.length === 0}
          >
            {saving ? "Saving…" : saved ? "✓ Attendance saved" : "Save attendance"}
          </PrimaryButton>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading attendance…</p>
        ) : (
          <div className="space-y-2">
            {students.map((student) => (
              <Card key={student.id} className="space-y-3 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{student.name}</p>

                    <p className="text-xs text-muted-foreground">
                      {student.id} · {cls}
                    </p>
                  </div>

                  <select
                    aria-label={`${student.name} attendance`}
                    value={records[student.id] ?? "Present"}
                    disabled={saving || !!loadError}
                    onChange={(event) =>
                      updateMark(student.id, event.target.value as AttendanceStatus)
                    }
                    className="h-11 min-w-32 rounded-lg border border-border bg-card px-2 text-sm"
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  value={remarks[student.id] ?? ""}
                  disabled={saving || !!loadError}
                  onChange={(event) => {
                    setRemarks((previous) => ({
                      ...previous,
                      [student.id]: event.target.value,
                    }));

                    setSaved(false);
                    setDirty(true);
                  }}
                  placeholder="Add note (optional)"
                  aria-label={`${student.name} note`}
                  className="h-11 w-full rounded-lg border border-border px-3 text-sm"
                />
              </Card>
            ))}

            {!students.length && (
              <Card className="p-6 text-center text-sm text-muted-foreground">
                No active students in this class.
              </Card>
            )}
          </div>
        )}
      </div>
      <ConfirmDialog
        open={pendingNavigation !== null}
        title="Discard unsaved attendance?"
        description="Leaving this attendance sheet will discard unsaved changes."
        confirmLabel="Discard"
        destructive
        onCancel={() => setPendingNavigation(null)}
        onConfirm={() => {
          if (pendingNavigation === "back") onBack();
          else if (pendingNavigation) setDate(pendingNavigation);
          setPendingNavigation(null);
          setDirty(false);
          setSaved(false);
        }}
      />
    </>
  );
}
