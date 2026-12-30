import { useEffect, useMemo, useState } from "react";
import { Download, Printer, Search } from "lucide-react";
import { classes } from "@/data/students";
import { Card, Chip, PageHeader, PrimaryButton, inputCls } from "@/components/shell/ui";
import { ReportPeriodControls } from "@/components/reports/ReportPeriodControls";
import {
  loadAttendanceReport,
  loadDemoAttendance,
  type AttendanceRecord,
} from "@/lib/attendance-store";
import { hasLocalDemoSession } from "@/lib/local-demo";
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
  doc.text(summary.map(([k, v]) => `${k}: ${v}`).join("   "), 14, 35);
  autoTable(doc, {
    head: [head],
    body: body.length
      ? body
      : [["No saved attendance for this selection", ...head.slice(1).map(() => "")]],
    startY: 40,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [67, 56, 202] },
  });
  doc.save(file);
}

function Stats({ items }: { items: [string, string][] }) {
  return (
    <div className="stats-grid gap-2.5">
      {items.map(([k, v]) => (
        <Card key={k} className="px-3.5 py-3">
          <p className="text-[11px] text-muted-foreground">{k}</p>
          <p className="text-lg font-bold text-ink">{v}</p>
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

function Empty() {
  return (
    <Card className="px-4 py-8 text-center">
      <p className="text-[13px] font-bold text-ink">No saved attendance</p>
      <p className="mt-1 text-[12px] text-muted-foreground">
        Mark and save attendance for a class, then it appears here for that date.
      </p>
    </Card>
  );
}

function DateTable({ rows }: { rows: AttendanceRecord[] }) {
  if (!rows.length) return <Empty />;
  return (
    <Card className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-left text-[12px]">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            {["Date", "Student", "Class", "Status"].map((h) => (
              <th key={h} className="px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.date}-${r.studentId}`} className="border-t border-border">
              <td className="px-3 py-2">{fmt(r.date)}</td>
              <td className="px-3 py-2 font-semibold text-ink">{r.studentName}</td>
              <td className="px-3 py-2">{r.className}</td>
              <td className="px-3 py-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusCls[r.status]}`}
                >
                  {r.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

const pct = (p: number | null) => (p === null ? "—" : `${p}%`);
function useRecords() {
  const [r, setR] = useState<AttendanceRecord[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    if (hasLocalDemoSession()) {
      setR(loadDemoAttendance());
      return;
    }
    loadAttendanceReport()
      .then((rows) => {
        if (active) setR(rows);
      })
      .catch((reason: unknown) => {
        if (active)
          setError(reason instanceof Error ? reason.message : "Unable to load attendance report");
      });
    return () => {
      active = false;
    };
  }, []);
  if (error) console.error(error);
  return r;
}

export function MonthlyAttendanceReport({ onBack }: { onBack: () => void }) {
  const today = reportToday();
  const records = useRecords();
  const [month, setMonth] = useState(Number(today.slice(5, 7)) - 1);
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [cls, setCls] = useState<string>("");
  const [search, setSearch] = useState("");
  const years = Array.from(
    { length: Math.max(year, Number(today.slice(0, 4)) + 1, 2027) - 2023 + 1 },
    (_, i) => 2023 + i,
  );
  const period: ReportPeriod = { mode: "month", date: today, month, year };
  const rows = useMemo(
    () => filterAttendance(records, { range: periodRange(period), className: cls, search }),
    [records, month, year, cls, search],
  );
  const s = summarize(rows);
  const stats: [string, string][] = [
    ["Total students", String(s.students)],
    ["Present", String(s.Present)],
    ["Absent", String(s.Absent)],
    ["Leave", String(s.Leave)],
    ["Late", String(s.Late)],
    ["Attendance", pct(s.percent)],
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
        <div className="no-print flex flex-wrap items-end gap-3">
          <label>
            <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">
              Month
            </span>
            <select
              aria-label="Month"
              className={inputCls}
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            >
              {reportMonths.map((m, i) => (
                <option key={m} value={i}>
                  {m}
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
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </label>
          <label className="relative min-w-[200px] flex-1">
            <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">
              Search student
            </span>
            <Search className="absolute bottom-3.5 left-3 h-4 w-4 text-muted-foreground" />
            <input
              aria-label="Search student"
              className={`${inputCls} pl-9`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Student name"
            />
          </label>
        </div>
        <div className="no-print filter-strip flex gap-2 overflow-x-auto pb-1">
          <Chip active={!cls} onClick={() => setCls("")}>
            All classes
          </Chip>
          {classes.map((c) => (
            <Chip key={c} active={cls === c} onClick={() => setCls(c)}>
              {c}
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
              ["Date", "Student", "Class", "Status"],
              rows.map((r) => [fmt(r.date), r.studentName, r.className, r.status]),
              `attendance-${year}-${String(month + 1).padStart(2, "0")}.pdf`,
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
  const records = useRecords();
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
  const s = summarize(rows);
  const students = byStudent(rows);
  const stats: [string, string][] = [
    ["Students", String(s.students)],
    ["Present", String(s.Present)],
    ["Absent", String(s.Absent)],
    ["Leave", String(s.Leave)],
    ["Late", String(s.Late)],
    ["Attendance", pct(s.percent)],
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
        <div className="no-print filter-strip flex gap-2 overflow-x-auto pb-1">
          {classes.map((c) => (
            <Chip key={c} active={cls === c} onClick={() => setCls(c)}>
              {c}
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
              students.map((x) => [
                x.name,
                String(x.Present),
                String(x.Absent),
                String(x.Leave),
                String(x.Late),
                pct(x.percent),
              ]),
              `attendance-${cls.replace(/\s+/g, "-").toLowerCase()}.pdf`,
            )
          }
        />
        {students.length ? (
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-[12px]">
              <thead className="bg-muted text-muted-foreground">
                <tr>
                  {["Student", "Present", "Absent", "Leave", "Late", "Attendance"].map((h) => (
                    <th key={h} className="px-3 py-2 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {students.map((x) => (
                  <tr key={x.studentId} className="border-t border-border">
                    <td className="px-3 py-2 font-semibold text-ink">{x.name}</td>
                    <td className="px-3 py-2 text-income">{x.Present}</td>
                    <td className="px-3 py-2 text-pending">{x.Absent}</td>
                    <td className="px-3 py-2 text-expense">{x.Leave}</td>
                    <td className="px-3 py-2 text-activity">{x.Late}</td>
                    <td className="px-3 py-2 font-bold">{pct(x.percent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        ) : null}
        <p className="pt-1 text-[13px] font-bold text-ink">Date-wise attendance</p>
        <DateTable rows={rows} />
      </div>
    </>
  );
}
