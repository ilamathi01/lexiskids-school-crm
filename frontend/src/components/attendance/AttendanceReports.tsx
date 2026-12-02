import { useEffect, useMemo, useState } from "react";
import { Download, Printer, Search } from "lucide-react";
import { classes } from "@/data/students";
import { Card, Chip, PageHeader, PrimaryButton, inputCls } from "@/components/shell/ui";
import { ReportPeriodControls } from "@/components/reports/ReportPeriodControls";
import { loadAttendance, type AttendanceRecord } from "@/lib/attendance-store";
import { byStudent, filterAttendance, summarize } from "@/lib/attendance-report";
import {
  periodLabel,
  periodRange,
  reportMonths,
  reportToday,
  type ReportPeriod,
} from "@/lib/report-period";

const statusCls: Record<AttendanceRecord["status"], string> = {
  Present: "bg-income-soft text-income",
  Absent: "bg-pending-soft text-pending",
  Leave: "bg-expense-soft text-expense",
  Late: "bg-activity-soft text-activity",
};

const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

async function downloadPdf(
  title: string,
  subtitle: string,
  summary: [string, string][],
  head: string[],
  body: string[][],
  file: string,
) {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF();
  doc.setFontSize(14);
  doc.text("lexiskidsplayschool", 14, 15);
  doc.setFontSize(12);
  doc.text(title, 14, 23);
  doc.setFontSize(9);
  doc.text(subtitle, 14, 29);
  doc.text(summary.map(([key, value]) => `${key}: ${value}`).join("   "), 14, 35);
  autoTable(doc, {
    head: [head],
    body: body.length
      ? body
      : [["No saved attendance for this selection", ...head.slice(1).map(() => "")]],
    startY: 40,
    styles: { fontSize: 8 },
  });
  doc.save(file);
}

function Stats({ items }: { items: [string, string][] }) {
  return (
    <div className="stats-grid gap-2.5">
      {items.map(([key, value]) => (
        <Card key={key} className="px-3.5 py-3">
          <p className="text-[11px] text-muted-foreground">{key}</p>
          <p className="text-lg font-bold text-ink">{value}</p>
        </Card>
      ))}
    </div>
  );
}

function Actions({ onPdf }: { onPdf: () => void }) {
  return (
    <div className="no-print flex flex-wrap gap-2">
      <PrimaryButton
        variant="ghost"
        className="flex items-center gap-2 border border-border bg-card text-ink"
        onClick={() => window.print()}
      >
        <Printer className="h-4 w-4" />
        Print
      </PrimaryButton>
      <PrimaryButton className="flex items-center gap-2" onClick={onPdf}>
        <Download className="h-4 w-4" />
        Download PDF
      </PrimaryButton>
    </div>
  );
}

function DateTable({ rows }: { rows: AttendanceRecord[] }) {
  if (!rows.length) {
    return (
      <Card className="px-4 py-8 text-center">
        <p className="text-[13px] font-bold text-ink">No saved attendance</p>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Mark and save attendance to build this report.
        </p>
      </Card>
    );
  }

  return (
    <Card className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-left text-[12px]">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            {["Date", "Student", "Class", "Status", "Notes"].map((heading) => (
              <th key={heading} className="px-3 py-2 font-semibold">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.date}-${row.studentId}`} className="border-t border-border">
              <td className="px-3 py-2">{fmt(row.date)}</td>
              <td className="px-3 py-2 font-semibold text-ink">{row.studentName}</td>
              <td className="px-3 py-2">{row.className}</td>
              <td className="px-3 py-2">
                <span
                  className={`rounded-full px-2 py-1 text-[10px] font-semibold ${statusCls[row.status]}`}
                >
                  {row.status}
                </span>
              </td>
              <td className="px-3 py-2">{row.remarks || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

const pct = (value: number | null) => (value === null ? "—" : `${value}%`);

function LoadState({ loading, error }: { loading: boolean; error: string }) {
  if (loading)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Loading attendance…
      </p>
    );
  if (error)
    return (
      <p role="alert" className="rounded-lg bg-pending-soft p-3 text-sm text-pending">
        {error}
      </p>
    );
  return null;
}

function useRecords() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;
    loadAttendance()
      .then((rows) => {
        if (isMounted) {
          setRecords(rows);
          setError("");
        }
      })
      .catch((cause: unknown) => {
        if (isMounted)
          setError(cause instanceof Error ? cause.message : "Unable to load attendance report.");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  return { records, loading, error };
}

export function MonthlyAttendanceReport({ onBack }: { onBack: () => void }) {
  const today = reportToday();
  const { records, loading, error } = useRecords();
  const [month, setMonth] = useState(Number(today.slice(5, 7)) - 1);
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [cls, setCls] = useState("");
  const [search, setSearch] = useState("");
  const years = Array.from(
    { length: Math.max(year, Number(today.slice(0, 4)) + 1, 2027) - 2023 + 1 },
    (_, index) => 2023 + index,
  );
  const period = useMemo<ReportPeriod>(
    () => ({ mode: "month", date: today, month, year }),
    [today, month, year],
  );
  const rows = useMemo(
    () =>
      filterAttendance(records, {
        range: periodRange(period),
        className: cls,
        search,
      }),
    [records, period, cls, search],
  );
  const summary = summarize(rows);
  const stats: [string, string][] = [
    ["Students", String(summary.students)],
    ["Present", String(summary.Present)],
    ["Absent", String(summary.Absent)],
    ["Leave", String(summary.Leave)],
    ["Late", String(summary.Late)],
    ["Attendance", pct(summary.percent)],
  ];
  const label = `${reportMonths[month]} ${year}${cls ? ` · ${cls}` : " · All classes"}${search ? ` · “${search}”` : ""}`;

  return (
    <>
      <PageHeader title="Monthly Attendance Report" onBack={onBack} />
      <div className="page-content space-y-3 pb-6 pt-3">
        <PrimaryButton
          variant="ghost"
          className="no-print border border-border bg-card text-primary"
          onClick={onBack}
        >
          ← Back to Attendance
        </PrimaryButton>
        <LoadState loading={loading} error={error} />
        <div className="no-print flex flex-wrap items-end gap-3">
          <label>
            <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">
              Month
            </span>
            <select
              aria-label="Month"
              className={inputCls}
              value={month}
              onChange={(event) => setMonth(Number(event.target.value))}
            >
              {reportMonths.map((name, index) => (
                <option key={name} value={index}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">Year</span>
            <select
              aria-label="Year"
              className={inputCls}
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
            >
              {years.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="relative min-w-[200px] flex-1">
            <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">
              Search student
            </span>
            <Search className="absolute bottom-3.5 left-3 h-4 w-4 text-muted-foreground" />
            <input
              className={`${inputCls} pl-9`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Student name"
            />
          </label>
        </div>
        <div className="no-print filter-strip flex gap-2 overflow-x-auto pb-1">
          <Chip active={!cls} onClick={() => setCls("")}>
            All classes
          </Chip>
          {classes.map((item) => (
            <Chip key={item} active={cls === item} onClick={() => setCls(item)}>
              {item}
            </Chip>
          ))}
        </div>
        <p className="text-[13px] font-semibold text-ink">{label}</p>
        <Stats items={stats} />
        <Actions
          onPdf={() =>
            void downloadPdf(
              "Monthly Attendance Report",
              label,
              stats,
              ["Date", "Student", "Class", "Status", "Notes"],
              rows.map((row) => [
                fmt(row.date),
                row.studentName,
                row.className,
                row.status,
                row.remarks ?? "",
              ]),
              "monthly-attendance.pdf",
            )
          }
        />
        <DateTable rows={rows} />
      </div>
    </>
  );
}

export function ClassAttendanceReport({ onBack }: { onBack: () => void }) {
  const today = reportToday();
  const { records, loading, error } = useRecords();
  const [cls, setCls] = useState<string>(classes[0]);
  const [period, setPeriod] = useState<ReportPeriod>({
    mode: "month",
    date: today,
    month: Number(today.slice(5, 7)) - 1,
    year: Number(today.slice(0, 4)),
  });
  const rows = useMemo(
    () => filterAttendance(records, { range: periodRange(period), className: cls }),
    [records, period, cls],
  );
  const summary = summarize(rows);
  const students = byStudent(rows);
  const stats: [string, string][] = [
    ["Students", String(summary.students)],
    ["Present", String(summary.Present)],
    ["Absent", String(summary.Absent)],
    ["Leave", String(summary.Leave)],
    ["Late", String(summary.Late)],
    ["Attendance", pct(summary.percent)],
  ];
  const label = `${cls} · ${periodLabel(period)}`;

  return (
    <>
      <PageHeader title="Class-wise Attendance Report" onBack={onBack} />
      <div className="page-content space-y-3 pb-6 pt-3">
        <PrimaryButton
          variant="ghost"
          className="no-print border border-border bg-card text-primary"
          onClick={onBack}
        >
          ← Back to Attendance
        </PrimaryButton>
        <LoadState loading={loading} error={error} />
        <div className="no-print filter-strip flex gap-2 overflow-x-auto pb-1">
          {classes.map((item) => (
            <Chip key={item} active={cls === item} onClick={() => setCls(item)}>
              {item}
            </Chip>
          ))}
        </div>
        <div className="no-print">
          <ReportPeriodControls period={period} today={today} onChange={setPeriod} />
        </div>
        <p className="text-[13px] font-semibold text-ink">{label}</p>
        <Stats items={stats} />
        <Actions
          onPdf={() =>
            void downloadPdf(
              "Class-wise Attendance Report",
              label,
              stats,
              ["Student", "Present", "Absent", "Leave", "Late", "Attendance %"],
              students.map((student) => [
                student.name,
                String(student.Present),
                String(student.Absent),
                String(student.Leave),
                String(student.Late),
                pct(student.percent),
              ]),
              "class-attendance.pdf",
            )
          }
        />
        {students.length > 0 && (
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-[12px]">
              <thead className="bg-muted text-muted-foreground">
                <tr>
                  {["Student", "Present", "Absent", "Leave", "Late", "Attendance"].map(
                    (heading) => (
                      <th key={heading} className="px-3 py-2 font-semibold">
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.studentId} className="border-t border-border">
                    <td className="px-3 py-2 font-semibold text-ink">{student.name}</td>
                    <td className="px-3 py-2 text-income">{student.Present}</td>
                    <td className="px-3 py-2 text-pending">{student.Absent}</td>
                    <td className="px-3 py-2">{student.Leave}</td>
                    <td className="px-3 py-2">{student.Late}</td>
                    <td className="px-3 py-2">{pct(student.percent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
        <p className="pt-1 text-[13px] font-bold text-ink">Date-wise attendance</p>
        <DateTable rows={rows} />
      </div>
    </>
  );
}
