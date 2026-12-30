import { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { Card, PageHeader, PrimaryButton, inputCls } from "@/components/shell/ui";
import { inr } from "@/data/fees";
import { localCareTime, useCareData } from "@/lib/daycare-store";
import { completedCareHours, daycareMonthlyReport } from "@/lib/daycare-report";
import { reportMonths, reportToday } from "@/lib/report-period";

const time = (value?: string) =>
  value && Number.isFinite(Date.parse(value)) ? localCareTime(value).replace("T", " ") : "—";
const sessionHead = [
  "Date",
  "Student",
  "Student ID",
  "Check-in (IST)",
  "Check-out (IST)",
  "Hours",
  "Session status",
  "Fees",
];
const studentHead = [
  "Student",
  "Student ID",
  "Days attended",
  "Completed",
  "In progress",
  "Absent",
  "Completed hours",
  "Monthly fees",
];

export function DaycareMonthlyReport({ onBack }: { onBack: () => void }) {
  const today = reportToday();
  const { data, visitsReady, visitsError } = useCareData();
  const [month, setMonth] = useState(Number(today.slice(5, 7)) - 1);
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const report = useMemo(
    () => daycareMonthlyReport(data.visits, year, month),
    [data.visits, year, month],
  );
  const recordYears = data.visits
    .map((v) => Number(v.date.slice(0, 4)))
    .filter((v) => Number.isInteger(v) && v >= 100 && v <= 9998);
  const firstYear = Math.min(2023, ...recordYears);
  const lastYear = Math.max(2027, Number(today.slice(0, 4)) + 1, ...recordYears);
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => firstYear + index);
  const label = `${reportMonths[month]} ${year} · Daycare`;
  const stats: [string, string][] = [
    ["Students", String(report.students.length)],
    ["Completed sessions", String(report.completed)],
    ["In-progress sessions", String(report.inProgress)],
    ["Completed daycare hours", report.hours.toFixed(2)],
    ["Monthly daycare fees", inr(report.amount)],
  ];
  const studentRows = report.students.map((s) => [
    s.name,
    s.studentId,
    String(s.days),
    String(s.completed),
    String(s.inProgress),
    String(s.absent),
    s.hours.toFixed(2),
    inr(s.amount),
  ]);
  const sessionRows = report.rows.map((v) => [
    v.date,
    v.studentName,
    v.studentId,
    time(v.checkIn),
    time(v.checkOut),
    v.status === "Absent" ? "0.00" : v.checkOut ? completedCareHours(v).toFixed(2) : "—",
    v.status === "Absent" ? "Absent" : v.checkOut ? "Completed" : "In progress",
    v.checkOut && v.amount !== undefined ? inr(v.amount) : "—",
  ]);
  const [error, setError] = useState("");
  const download = async () => {
    try {
      setError("");
      const { jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");
      const doc = new jsPDF({ orientation: "landscape" });
      doc.setFontSize(14);
      doc.text("lexiskidsplayschool", 14, 15);
      doc.setFontSize(12);
      doc.text("Daycare Monthly Report", 14, 23);
      doc.setFontSize(9);
      doc.text(label, 14, 29);
      // PDF's standard font cannot render the rupee glyph.
      const pdfText = (text: string) => text.replace(/₹/g, "Rs. ");
      doc.text(stats.map(([k, v]) => `${k}: ${pdfText(v)}`).join("   "), 14, 35);
      autoTable(doc, {
        head: [studentHead],
        body: studentRows.length
          ? studentRows.map((row) => row.map(pdfText))
          : [["No saved daycare attendance"]],
        startY: 40,
        styles: { fontSize: 8 },
      });
      doc.addPage();
      doc.text(`Daycare sessions · ${label}`, 14, 15);
      autoTable(doc, {
        head: [sessionHead],
        body: sessionRows.length
          ? sessionRows.map((row) => row.map(pdfText))
          : [["No saved daycare attendance"]],
        startY: 22,
        styles: { fontSize: 8 },
      });
      doc.save(`daycare-attendance-${year}-${String(month + 1).padStart(2, "0")}.pdf`);
    } catch {
      setError("Unable to download the report. Please try again.");
    }
  };

  return (
    <>
      <PageHeader title="Daycare Monthly Report" onBack={onBack} />
      <div className="page-content space-y-3 pb-6 pt-3">
        {!visitsReady && (
          <p role="status" className="text-sm text-muted-foreground">
            Loading daycare report from server…
          </p>
        )}
        {visitsError && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {visitsError}
          </p>
        )}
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
        </div>
        <p className="text-[13px] font-semibold text-ink">{label}</p>
        <div className="stats-grid gap-2.5">
          {stats.map(([k, v]) => (
            <Card key={k} className="px-3.5 py-3">
              <p className="text-[11px] text-muted-foreground">{k}</p>
              <p className="text-lg font-bold text-ink">{v}</p>
            </Card>
          ))}
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <PrimaryButton
            variant="ghost"
            className="flex items-center gap-2 border border-border bg-card text-ink"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
            Print
          </PrimaryButton>
          <PrimaryButton className="flex items-center gap-2" onClick={() => void download()}>
            <Download className="h-4 w-4" />
            Download PDF
          </PrimaryButton>
        </div>
        {error && (
          <p role="alert" className="text-[12px] text-pending">
            {error}
          </p>
        )}
        {report.rows.length ? (
          <>
            <h2 className="pt-1 text-[13px] font-bold text-ink">Student-wise daycare summary</h2>
            <ReportTable
              label="Student-wise daycare summary"
              head={studentHead}
              rows={studentRows}
            />
            <h2 className="pt-1 text-[13px] font-bold text-ink">
              Monthly check-in and check-out details
            </h2>
            <ReportTable label="Monthly daycare sessions" head={sessionHead} rows={sessionRows} />
          </>
        ) : (
          <Card className="px-4 py-8 text-center">
            <p className="text-[13px] font-bold text-ink">No saved daycare attendance</p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              {reportMonths[month]} {year}
            </p>
          </Card>
        )}
      </div>
    </>
  );
}

function ReportTable({ label, head, rows }: { label: string; head: string[]; rows: string[][] }) {
  return (
    <Card className="overflow-x-auto">
      <table aria-label={label} className="w-full min-w-[900px] text-left text-[12px]">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-border">
              {row.map((cell, j) => (
                <td
                  key={j}
                  className={`px-3 py-2 ${j === 0 ? "font-semibold text-ink" : "whitespace-nowrap"}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
