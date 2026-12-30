import { useEffect, useMemo, useState } from "react";
import { BarChart3, ChevronRight, Check } from "lucide-react";

import { classes, type ClassName, type Student } from "@/data/students";
import { Card, PageHeader, PrimaryButton } from "@/components/shell/ui";
import { reportToday } from "@/lib/report-period";

import {
  loadAttendance,
  loadDemoAttendance,
  saveClassAttendance,
  saveDemoAttendance,
} from "@/lib/attendance-store";
import { hasLocalDemoSession } from "@/lib/local-demo";
import { hasSessionRole } from "@/lib/session";
import { loadStudents } from "@/lib/student-store";

import { ClassAttendanceReport, MonthlyAttendanceReport } from "./AttendanceReports";

import { DaycareMonthlyReport } from "./DaycareMonthlyReport";
import { DaycareAttendance } from "./DaycareAttendance";
import { apiFetch } from "@/lib/session";

const statuses = ["Present", "Absent", "Leave", "Late"] as const;
type Status = (typeof statuses)[number];

const styles: Record<Status, { on: string; text: string; soft: string }> = {
  Present: {
    on: "bg-income text-primary-foreground",
    text: "text-income",
    soft: "bg-income-soft",
  },
  Absent: {
    on: "bg-pending text-primary-foreground",
    text: "text-pending",
    soft: "bg-pending-soft",
  },
  Leave: {
    on: "bg-expense text-primary-foreground",
    text: "text-expense",
    soft: "bg-expense-soft",
  },
  Late: {
    on: "bg-activity text-primary-foreground",
    text: "text-activity",
    soft: "bg-activity-soft",
  },
};

const todayIso = () => reportToday();

export function AttendanceModule({ demo: demoProp }: { demo?: boolean } = {}) {
  const isDemo = Boolean(demoProp) || hasLocalDemoSession();
  const canDaycare = isDemo || hasSessionRole("ADMIN", "OFFICE");
  const [students, setStudents] = useState<Student[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [studentsError, setStudentsError] = useState("");
  const [careDate, setCareDate] = useState(todayIso());

  useEffect(() => {
    let active = true;
    if (isDemo) {
      setStudents(loadStudents());
      setStudentsLoading(false);
      return;
    }
    apiFetch("/api/students")
      .then(async (response) => {
        const body = await response.json().catch(() => []);
        if (!response.ok) throw new Error(`Unable to load students (${response.status})`);
        if (!Array.isArray(body)) throw new Error("Invalid student response from server");
        type BackendStudent = {
          id?: number | string;
          studentName?: string | null;
          className?: string | null;
          dateOfBirth?: string | null;
          joiningDate?: string | null;
          parentName?: string | null;
          phone?: string | null;
          whatsappNumber?: string | null;
          emergencyContact?: string | null;
          status?: string | null;
          documents?: unknown;
          activities?: unknown;
          daycare?: unknown;
        };
        const mapped: Student[] = (body as BackendStudent[]).map((row) => ({
          id: String(row.id ?? ""),
          name: String(row.studentName ?? ""),
          className: (["Play Group", "Pre-KG", "LKG", "UKG"].includes(String(row.className))
            ? String(row.className)
            : "Play Group") as ClassName,
          dob: String(row.dateOfBirth ?? ""),
          joined: String(row.joiningDate ?? ""),
          parent: String(row.parentName ?? ""),
          phone: String(row.phone ?? ""),
          whatsapp: String(row.whatsappNumber ?? row.phone ?? ""),
          emergency: String(row.emergencyContact ?? ""),
          status: row.status === "Left" ? "Left" : "Active",
          documents: Array.isArray(row.documents) ? row.documents.map(String) : [],
          activities: Array.isArray(row.activities) ? row.activities.map(String) : [],
          daycare: row.daycare === true,
        }));
        if (active) setStudents(mapped);
      })
      .catch((error: unknown) => {
        if (active)
          setStudentsError(error instanceof Error ? error.message : "Unable to load students");
      })
      .finally(() => {
        if (active) setStudentsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const active = students.filter((s) => s.status === "Active");

  const [tab, setTab] = useState<"Class" | "Daycare">("Class");
  const [cls, setCls] = useState<ClassName | null>(null);

  const [report, setReport] = useState<"monthly" | "class" | "daycare" | null>(null);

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
    return (
      <MarkAttendance cls={cls} students={students} demo={isDemo} onBack={() => setCls(null)} />
    );
  }

  return (
    <>
      <PageHeader title="Attendance" />

      <div className="page-content space-y-3 pt-3">
        {studentsLoading && (
          <p role="status" className="text-sm text-muted-foreground">
            Loading students from server…
          </p>
        )}
        {studentsError && (
          <p role="alert" className="text-sm text-destructive">
            {studentsError}
          </p>
        )}
        {canDaycare && (
          <div className="grid grid-cols-2 rounded-[12px] bg-muted p-1">
            {(["Class", "Daycare"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`h-10 rounded-[10px] text-[13px] font-bold ${
                  tab === t ? "bg-card text-primary shadow-card" : "text-muted-foreground"
                }`}
              >
                {t === "Class" ? "Class attendance" : "Daycare"}
              </button>
            ))}
          </div>
        )}

        {tab === "Class" ? (
          <>
            <p className="px-1 text-[13px] font-bold text-ink">Select class</p>

            <div className="class-grid gap-2.5">
              {classes.map((c) => {
                const n = active.filter((s) => s.className === c).length;

                return (
                  <button
                    key={c}
                    disabled={studentsLoading || !!studentsError}
                    onClick={() => setCls(c)}
                    className="text-left disabled:opacity-50"
                  >
                    <Card className="flex min-h-[62px] items-center justify-between px-3.5 py-3">
                      <div>
                        <p className="text-[13px] font-bold text-ink">{c}</p>
                        <p className="text-[11px] text-muted-foreground">{n} students</p>
                      </div>

                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </Card>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <input
              type="date"
              aria-label="Daycare attendance date"
              max={todayIso()}
              value={careDate}
              onChange={(e) => setCareDate(e.target.value)}
              className="h-9 rounded-lg border border-border bg-card px-3 text-[12px]"
            />

            <DaycareAttendance students={students} date={careDate} />
          </>
        )}

        <p className="px-1 pt-2 text-[13px] font-bold text-ink">Reports</p>

        <div className="record-grid gap-2.5">
          {(tab === "Class"
            ? ([
                ["monthly", "Monthly Report", "Month-wise attendance for all classes"],
                ["class", "Class-wise Report", "Per-student totals for one class"],
              ] as const)
            : ([
                [
                  "daycare",
                  "Daycare Monthly Report",
                  "Month-wise daycare sessions, hours and fees",
                ],
              ] as const)
          ).map(([id, r, sub]) => (
            <button
              key={id}
              onClick={() => setReport(id)}
              className="block w-full cursor-pointer rounded-[14px] text-left transition-shadow hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Card className="flex min-h-[60px] items-center gap-3 px-3.5 py-2.5">
                <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-primary-soft text-primary">
                  <BarChart3 className="h-[18px] w-[18px]" />
                </span>

                <div className="flex-1">
                  <p className="text-[13px] font-bold text-ink">{r}</p>
                  <p className="text-[11px] text-muted-foreground">{sub}</p>
                </div>

                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </Card>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

// ======================================================
// CLASS ATTENDANCE
// Date-wise and class-wise attendance loading and saving
// ======================================================

function MarkAttendance({
  cls,
  students,
  demo = false,
  onBack,
}: {
  cls: ClassName;
  students: Student[];
  demo?: boolean;
  onBack: () => void;
}) {
  const list = useMemo(
    () => students.filter((s) => s.status === "Active" && s.className === cls),
    [students, cls],
  );

  // Current selected attendance date
  const [date, setDate] = useState(todayIso());

  // No attendance is selected by default for a new date
  const [marks, setMarks] = useState<Record<string, Status>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  // Mark all students present
  const allPresent = () =>
    Object.fromEntries(list.map((s) => [s.id, "Present"])) as Record<string, Status>;

  // ====================================================
  // IMPORTANT:
  // Whenever date or class changes, load only that
  // particular date's saved attendance.
  //
  // If no saved records exist, show a blank attendance
  // sheet instead of showing previous date's attendance.
  // ====================================================

  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [attendanceError, setAttendanceError] = useState("");

  useEffect(() => {
    let active = true;
    setLoadingAttendance(true);
    setAttendanceError("");
    const loader = demo
      ? Promise.resolve(
          loadDemoAttendance().filter((record) => record.date === date && record.className === cls),
        )
      : loadAttendance(date, cls);
    loader
      .then((dateRecords) => {
        if (!active) return;
        if (dateRecords.length > 0) {
          const savedMarks: Record<string, Status> = {};
          const savedRemarks: Record<string, string> = {};

          dateRecords.forEach((record) => {
            savedMarks[record.studentId] = record.status;
            savedRemarks[record.studentId] = record.remarks ?? "";
          });

          setMarks(savedMarks);
          setRemarks(savedRemarks);
          setSaved(true);
        } else {
          // New date: clear previous date's attendance
          setMarks({});
          setRemarks({});
          setSaved(false);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        setMarks({});
        setRemarks({});
        setSaved(false);
        setAttendanceError(error instanceof Error ? error.message : "Unable to load attendance");
      })
      .finally(() => {
        if (active) setLoadingAttendance(false);
      });
    return () => {
      active = false;
    };
  }, [date, cls]);

  // Update individual student attendance
  const set = (id: string, st: Status) => {
    setMarks((previous) => ({
      ...previous,
      [id]: st,
    }));

    setSaved(false);
  };

  // Attendance totals
  const totals = statuses.map(
    (st) => [st, Object.values(marks).filter((m) => m === st).length] as const,
  );

  const btn =
    "flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[13px] font-bold";

  // ====================================================
  // SAVE ATTENDANCE
  // Only marked students are saved.
  // Existing records for other dates remain untouched.
  // ====================================================

  const [saving, setSaving] = useState(false);
  const handleSave = async () => {
    const records = list
      .filter((s) => marks[s.id] !== undefined)
      .map((s) => ({
        date,
        studentId: s.id,
        studentName: s.name,
        className: cls,
        status: marks[s.id] as Status,
        remarks: remarks[s.id] ?? "",
      }));

    if (!records.length) {
      setAttendanceError("Mark attendance for at least one student before saving.");
      return;
    }
    setSaving(true);
    setAttendanceError("");
    try {
      if (demo) {
        saveDemoAttendance(date, cls, records);
      } else {
        await saveClassAttendance(date, cls, records);
      }
      setSaved(true);
    } catch (error) {
      setAttendanceError(error instanceof Error ? error.message : "Unable to save attendance");
      setSaved(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title={`${cls} · Attendance sheet`}
        onBack={onBack}
        action={
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
            }}
            aria-label="Attendance date"
            className="h-9 rounded-full bg-primary-soft px-3 text-[11px] font-semibold text-primary outline-none"
          />
        }
      />

      <div className="page-content space-y-3 pt-3">
        {/* Attendance Summary */}
        <div className="grid grid-cols-4 gap-2">
          {totals.map(([st, n]) => (
            <div key={st} className={`rounded-[12px] py-2 text-center ${styles[st].soft}`}>
              <p className={`text-lg font-bold ${styles[st].text}`}>{n}</p>

              <p className={`text-[10px] font-semibold ${styles[st].text}`}>{st}</p>
            </div>
          ))}
        </div>

        {/* Attendance Actions */}
        {loadingAttendance && (
          <p role="status" className="text-xs text-muted-foreground">
            Loading saved attendance…
          </p>
        )}
        {attendanceError && (
          <p role="alert" className="text-xs text-destructive">
            {attendanceError}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setMarks(allPresent());
              setSaved(false);
            }}
            className={`${btn} border border-income bg-income-soft text-income`}
          >
            <Check className="h-4 w-4" />
            Mark All Present
          </button>

          <button
            onClick={() => {
              setMarks({});
              setRemarks({});
              setSaved(false);
            }}
            className={`${btn} border border-border bg-card text-ink`}
          >
            Reset
          </button>

          <PrimaryButton
            onClick={() => void handleSave()}
            disabled={saving || loadingAttendance || !!attendanceError}
            className="ml-auto"
          >
            {saving ? "Saving…" : saved ? "✓ Attendance saved" : "Save Attendance"}
          </PrimaryButton>
        </div>

        {/* Attendance Table */}
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-muted text-left text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2.5">Student Name</th>
                <th className="px-3 py-2.5">Student ID</th>
                <th className="px-3 py-2.5">Class</th>

                {statuses.map((st) => (
                  <th key={st} className={`px-2 py-2.5 text-center ${styles[st].text}`}>
                    {st}
                  </th>
                ))}

                <th className="px-3 py-2.5">Remarks</th>
              </tr>
            </thead>

            <tbody>
              {list.map((s) => (
                <tr key={s.id} className="border-t border-border hover:bg-muted/50">
                  <td className="px-3 py-2 font-bold text-ink">{s.name}</td>

                  <td className="px-3 py-2 text-muted-foreground">{s.id}</td>

                  <td className="px-3 py-2 text-muted-foreground">{s.className}</td>

                  {statuses.map((st) => {
                    const on = marks[s.id] === st;

                    return (
                      <td key={st} className="px-2 py-2 text-center">
                        <label className="inline-grid cursor-pointer place-items-center">
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => set(s.id, st)}
                            aria-label={`${s.name} ${st}`}
                            className="peer sr-only"
                          />

                          <span
                            className={`grid h-[18px] w-[18px] place-items-center rounded-[4px] border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-1 ${
                              on ? `${styles[st].on} border-transparent` : "border-border bg-card"
                            }`}
                          >
                            {on && <Check className="h-3 w-3" strokeWidth={3.5} />}
                          </span>
                        </label>
                      </td>
                    );
                  })}

                  <td className="px-3 py-2">
                    <input
                      value={remarks[s.id] ?? ""}
                      onChange={(e) => {
                        setRemarks((previous) => ({
                          ...previous,
                          [s.id]: e.target.value,
                        }));

                        setSaved(false);
                      }}
                      placeholder="Add remark"
                      aria-label={`${s.name} remarks`}
                      className="h-8 w-full min-w-[120px] rounded-[8px] border border-border bg-card px-2 text-[12px] outline-none focus:border-primary"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {list.length === 0 && (
            <p className="py-8 text-center text-[13px] text-muted-foreground">
              No active students in this class.
            </p>
          )}
        </Card>
      </div>
    </>
  );
}
