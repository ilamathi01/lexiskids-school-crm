import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { loadExpenses } from "@/lib/expense-store";
import { loadAttendance, type AttendanceRecord } from "@/lib/attendance-store";
import { loadFeePayments, type FeePayment } from "@/lib/fee-payment-store";
import type { Expense } from "@/data/staff";
import { Card, PageHeader } from "@/components/shell/ui";
import { inr } from "@/data/fees";
import { aggregateReports, reportSeries, reportSources } from "@/data/reports";
import { hasCareCharge, useCareData } from "@/lib/daycare-store";
import { inRange, periodLabel, reportToday, type ReportPeriod } from "@/lib/report-period";
import { ReportPeriodControls } from "./ReportPeriodControls";

type Tone = "primary" | "income" | "pending" | "expense" | "daycare" | "activity";
const bar: Record<Tone, string> = {
  primary: "bg-primary",
  income: "bg-income",
  pending: "bg-pending",
  expense: "bg-expense",
  daycare: "bg-daycare",
  activity: "bg-activity",
};
const soft: Record<Tone, string> = {
  primary: "bg-primary-soft text-primary",
  income: "bg-income-soft text-income",
  pending: "bg-pending-soft text-pending",
  expense: "bg-expense-soft text-expense",
  daycare: "bg-daycare-soft text-daycare",
  activity: "bg-activity-soft text-activity",
};

function ReportCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="space-y-3 p-4">
      <h2 className="text-[13px] font-bold text-ink">{title}</h2>
      {children}
    </Card>
  );
}
function Stats({ items }: { items: [string, string, Tone][] }) {
  return (
    <div
      className={`grid gap-2 ${items.length >= 4 ? "grid-cols-4" : items.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}
    >
      {items.map(([l, v, t]) => (
        <div key={l} className={`rounded-[12px] px-1.5 py-2 text-center ${soft[t]}`}>
          <p className="break-words text-[13px] font-bold">{v}</p>
          <p className="text-[10px] font-semibold">{l}</p>
        </div>
      ))}
    </div>
  );
}
function Bars({
  rows,
  tone = "primary",
  money,
}: {
  rows: [string, number][];
  tone?: Tone;
  money?: boolean;
}) {
  if (!rows.some((row) => row[1] > 0)) return <Empty />;
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <div className="space-y-1.5">
      {rows.map(([l, v]) => (
        <div
          key={l}
          className="grid grid-cols-[88px_minmax(0,1fr)_64px] items-center gap-2 text-[11px]"
        >
          <span className="truncate text-muted-foreground">{l}</span>
          <span className="h-2 rounded-full bg-muted">
            <span
              className={`block h-2 rounded-full ${bar[tone]}`}
              style={{ width: `${(v / max) * 100}%` }}
            />
          </span>
          <span className="text-right font-semibold text-ink">{money ? inr(v) : v}</span>
        </div>
      ))}
    </div>
  );
}
function Empty() {
  return <p className="py-2 text-[11px] text-muted-foreground">No records for this period.</p>;
}
function Unavailable({ children }: { children: ReactNode }) {
  return <p className="py-2 text-[11px] text-muted-foreground">{children}</p>;
}

export function ReportsModule() {
  const [today] = useState(() => reportToday());
  const [period, setPeriod] = useState<ReportPeriod>(() => ({
    mode: "month",
    date: today,
    month: Number(today.slice(5, 7)) - 1,
    year: Number(today.slice(0, 4)),
  }));
  const { data } = useCareData();
  const [attendanceRows, setAttendanceRows] = useState<AttendanceRecord[]>([]);
  const [attendanceStatus, setAttendanceStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [attendanceError, setAttendanceError] = useState("");

  const refreshAttendance = useCallback(async () => {
    setAttendanceStatus("loading");
    setAttendanceError("");
    try {
      const rows = await loadAttendance();
      setAttendanceRows(rows);
      setAttendanceStatus("ready");
    } catch (error) {
      setAttendanceRows([]);
      setAttendanceError(
        error instanceof Error ? error.message : "Could not load attendance records.",
      );
      setAttendanceStatus("error");
    }
  }, []);

  useEffect(() => {
    void refreshAttendance();
  }, [refreshAttendance]);
  const [feePayments, setFeePayments] = useState<FeePayment[]>([]);
  const [feePaymentStatus, setFeePaymentStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [feePaymentError, setFeePaymentError] = useState("");

  const refreshFeePayments = useCallback(async () => {
    setFeePaymentStatus("loading");
    setFeePaymentError("");
    try {
      const rows = await loadFeePayments();
      setFeePayments(rows);
      setFeePaymentStatus("ready");
    } catch (error) {
      setFeePayments([]);
      setFeePaymentError(error instanceof Error ? error.message : "Could not load fee payments.");
      setFeePaymentStatus("error");
    }
  }, []);

  useEffect(() => {
    void refreshFeePayments();
  }, [refreshFeePayments]);
  const [liveExpenses, setLiveExpenses] = useState<Expense[]>([]);
  const [expenseStatus, setExpenseStatus] = useState<"loading" | "ready" | "error">("loading");
  const [expenseError, setExpenseError] = useState("");

  const refreshExpenses = useCallback(async () => {
    setExpenseStatus("loading");
    setExpenseError("");
    try {
      const rows = await loadExpenses();
      setLiveExpenses(rows);
      setExpenseStatus("ready");
    } catch (error) {
      setLiveExpenses([]);
      setExpenseError(error instanceof Error ? error.message : "Could not load expenses.");
      setExpenseStatus("error");
    }
  }, []);

  useEffect(() => {
    void refreshExpenses();
  }, [refreshExpenses]);
  const sources = useMemo(
    () => ({
      ...reportSources,
      expenses: liveExpenses,
      careVisits: data.visits,
    }),
    [data.visits, liveExpenses],
  );
  const report = useMemo(() => aggregateReports(period, sources, today), [period, today, sources]);
  const series = useMemo(() => reportSeries(period, sources), [period, sources]);
  const periodAttendance = useMemo(
    () => attendanceRows.filter((row) => inRange(row.date, report.range)),
    [attendanceRows, report.range],
  );
  const periodFeePayments = useMemo(
    () => feePayments.filter((payment) => inRange(payment.paymentDate.slice(0, 10), report.range)),
    [feePayments, report.range],
  );
  const feeCollection = useMemo(() => {
    const byMethod = new Map<string, number>();
    for (const payment of periodFeePayments) {
      byMethod.set(
        payment.paymentMethod,
        (byMethod.get(payment.paymentMethod) ?? 0) + payment.amount,
      );
    }

    return {
      total: periodFeePayments.reduce((sum, payment) => sum + payment.amount, 0),
      count: periodFeePayments.length,
      byMethod: [...byMethod.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [periodFeePayments]);
  const attendanceCounts = useMemo(
    () => ({
      Present: periodAttendance.filter((row) => row.status === "Present").length,
      Absent: periodAttendance.filter((row) => row.status === "Absent").length,
      Leave: periodAttendance.filter((row) => row.status === "Leave").length,
      Late: periodAttendance.filter((row) => row.status === "Late").length,
    }),
    [periodAttendance],
  );
  // Include saved manual daycare bills in financial totals, not attendance counts.
  const careRows = data.visits.filter((v) => hasCareCharge(v) && inRange(v.date, report.range));
  const careByStudent = Object.entries(
    careRows.reduce<Record<string, number>>((n, v) => {
      const label = `${v.studentName} · ${v.studentId}`;
      n[label] = (n[label] ?? 0) + (v.amount ?? 0);
      return n;
    }, {}),
  );
  const label = periodLabel(period);
  const future = report.range.start > today;
  return (
    <>
      <PageHeader title="Reports" />
      <div className="page-content space-y-3 pt-3">
        <ReportPeriodControls period={period} today={today} onChange={setPeriod} />
        <p className="text-[11px] text-muted-foreground">
          Saved daycare visits and payments are included. Expense figures use backend records.
          {expenseStatus === "loading" && " Loading expenses..."}
          {expenseStatus === "error" && ` Expense data unavailable: ${expenseError}`}
        </p>
        {future && (
          <p role="status" className="text-[11px] text-muted-foreground">
            Future period: scheduled records only; completed payment and attendance history is
            unavailable.
          </p>
        )}
        <div className="record-grid gap-3" data-testid="report-cards">
          <ReportCard title={`Income vs Expenses · ${label}`}>
            <Stats
              items={[
                ["Income", "—", "income"],
                ["Expenses", expenseStatus === "ready" ? inr(report.expenseTotal) : "—", "expense"],
                ["Net income", "—", "primary"],
              ]}
            />
            <Stats
              items={[
                ["Daycare collected", inr(report.care.collected), "daycare"],
                ["Daycare pending", inr(report.care.pending), "pending"],
              ]}
            />
            <Unavailable>
              Total income and net income unavailable: school payment history is missing.
            </Unavailable>
            {expenseStatus === "loading" ? (
              <Unavailable>Loading expense chart...</Unavailable>
            ) : expenseStatus === "error" ? (
              <Unavailable>
                Expense chart unavailable because backend data could not be loaded.
              </Unavailable>
            ) : (
              <div className="overflow-x-auto">
                <div
                  className="flex h-28 min-w-full items-end gap-2"
                  style={{ minWidth: series.length > 12 ? 620 : undefined }}
                  role="img"
                  aria-label={`Expense chart for ${label}`}
                >
                  {series.map((point) => (
                    <div
                      key={point.label}
                      className="flex min-w-0 flex-1 flex-col items-center gap-1"
                      title={`${point.label}: ${inr(point.expenseTotal)}`}
                    >
                      <div className="flex h-24 w-full items-end justify-center">
                        <span
                          className="w-3 rounded-t-[4px] bg-expense"
                          style={{
                            height: `${(point.expenseTotal / Math.max(1, ...series.map((row) => row.expenseTotal))) * 100}%`,
                          }}
                        />
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {point.label.slice(0, 3)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {expenseStatus === "ready" && report.expenses.length === 0 && <Empty />}
          </ReportCard>
          <ReportCard title={`Attendance · ${label}`}>
            {attendanceStatus === "loading" ? (
              <Unavailable>Loading attendance records...</Unavailable>
            ) : attendanceStatus === "error" ? (
              <div role="alert" className="space-y-2">
                <Unavailable>{attendanceError || "Could not load attendance records."}</Unavailable>
                <button
                  type="button"
                  onClick={() => void refreshAttendance()}
                  className="text-xs font-semibold text-primary underline"
                >
                  Retry
                </button>
              </div>
            ) : (
              <>
                <Stats
                  items={[
                    ["Present", String(attendanceCounts.Present), "income"],
                    ["Absent", String(attendanceCounts.Absent), "pending"],
                    ["Leave", String(attendanceCounts.Leave), "expense"],
                    ["Late", String(attendanceCounts.Late), "activity"],
                  ]}
                />
                {periodAttendance.length === 0 ? (
                  <Empty />
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    {periodAttendance.length} saved attendance records for {label}.
                  </p>
                )}
              </>
            )}
          </ReportCard>
          <ReportCard title="Fee collection">
            <Stats
              items={[
                ["Daycare collected", inr(report.care.collected), "daycare"],
                ["Daycare pending", inr(report.care.pending), "pending"],
              ]}
            />
            {feePaymentStatus === "loading" ? (
              <Unavailable>Loading fee payments...</Unavailable>
            ) : feePaymentStatus === "error" ? (
              <div role="alert" className="space-y-2">
                <Unavailable>{feePaymentError || "Could not load fee payments."}</Unavailable>
                <button
                  type="button"
                  onClick={() => void refreshFeePayments()}
                  className="text-xs font-semibold text-primary underline"
                >
                  Retry
                </button>
              </div>
            ) : (
              <>
                <Stats
                  items={[
                    ["Collected in period", inr(feeCollection.total), "income"],
                    ["Transactions", String(feeCollection.count), "activity"],
                  ]}
                />
                {feeCollection.count === 0 ? (
                  <Empty />
                ) : (
                  <Bars tone="income" money rows={feeCollection.byMethod} />
                )}
              </>
            )}
            <Unavailable>
              Historical pending fee balances are not available from current balance records.
            </Unavailable>
          </ReportCard>
          <ReportCard title="Pending fees · by term">
            <Unavailable>
              Historical term balances unavailable: fee records contain current balances only.
            </Unavailable>
          </ReportCard>
          <ReportCard title="Expenses">
            {expenseStatus === "loading" ? (
              <Unavailable>Loading expenses...</Unavailable>
            ) : expenseStatus === "error" ? (
              <div role="alert" className="space-y-2">
                <Unavailable>{expenseError || "Could not load expenses."}</Unavailable>
                <button
                  type="button"
                  onClick={() => void refreshExpenses()}
                  className="text-xs font-semibold text-primary underline"
                >
                  Retry
                </button>
              </div>
            ) : (
              <>
                <Stats
                  items={[
                    ["Total expenses", inr(report.expenseTotal), "pending"],
                    ["Categories", String(report.expenseCategories.length), "expense"],
                  ]}
                />
                <Bars tone="expense" money rows={report.expenseCategories} />
              </>
            )}
          </ReportCard>
          <ReportCard title="Salary">
            <Stats
              items={[
                ["Net payable", "—", "primary"],
                ["Paid", "—", "income"],
                ["Pending", "—", "pending"],
              ]}
            />
            <Unavailable>No dated salary runs or salary payment records.</Unavailable>
          </ReportCard>
          <ReportCard title="Student report · joined in period">
            <Stats
              items={[
                ["Joined", String(report.students.length), "primary"],
                ["Daycare", String(report.students.filter((row) => row.daycare).length), "daycare"],
              ]}
            />
            <Bars rows={report.studentsByClass} />
            <Unavailable>
              Uses joining dates. Historical active/left status is unavailable.
            </Unavailable>
          </ReportCard>
          <ReportCard title="Enquiry report · by source">
            <Stats
              items={[
                ["Enquiries", String(report.enquiries.length), "primary"],
                [
                  "Currently open",
                  String(
                    report.enquiries.filter(
                      (row) => row.stage !== "Admission" && row.stage !== "Lost",
                    ).length,
                  ),
                  "expense",
                ],
              ]}
            />
            <Bars rows={report.enquiriesBySource.filter((row) => row[1] > 0)} />
          </ReportCard>
          <ReportCard title="Admission report · pipeline">
            <Stats
              items={[
                ["Admissions", String(report.admissions.length), "income"],
                ["Enquiries", String(report.enquiries.length), "primary"],
              ]}
            />
            <Bars tone="income" rows={report.enquiriesByStage} />
            <p className="text-[11px] text-muted-foreground">
              Admissions use admission dates. Pipeline shows current stages of enquiries created in
              this period.
            </p>
          </ReportCard>
          <ReportCard title="Follow-up report">
            <Stats
              items={[
                ["Due", String(report.followUpDue), "expense"],
                ["Overdue", String(report.followUpOverdue), "pending"],
                ["Completed", String(report.followUpCompleted), "income"],
              ]}
            />
            {report.followUps.length === 0 && <Empty />}
            <p className="text-[11px] text-muted-foreground">
              Scheduled follow-up dates; completion status reflects the current record.
            </p>
          </ReportCard>
          <ReportCard title={`Daycare billing · ${label}`}>
            <Stats
              items={[
                ["Saved charges", inr(report.care.charges), "daycare"],
                ["Collected", inr(report.care.collected), "income"],
                ["Pending", inr(report.care.pending), "pending"],
              ]}
            />
            <Stats
              items={[
                ["Total billed", inr(report.care.charges), "daycare"],
                ["Children", String(new Set(careRows.map((v) => v.studentId)).size), "primary"],
              ]}
            />
            <Bars tone="daycare" money rows={careByStudent} />
            <p className="text-[11px] text-muted-foreground">
              Saved attendance charges only; sample logs are excluded. Collected amounts use payment
              dates.
            </p>
          </ReportCard>
          <ReportCard title={`Extra-curricular revenue share · ${label}`}>
            <Stats
              items={[
                [
                  "Collected",
                  report.activityTotal === null ? "—" : inr(report.activityTotal),
                  "primary",
                ],
                ["Teacher share", "—", "activity"],
                ["School share", "—", "income"],
              ]}
            />
            {report.activityTotal === null ? (
              <Unavailable>
                Activity payments have a billing month but no exact payment date; day-wise
                collection unavailable.
              </Unavailable>
            ) : (
              <>
                <Bars
                  tone="activity"
                  money
                  rows={Object.entries(
                    report.activities.reduce<Record<string, number>>((totals, row) => {
                      totals[row.activity] = (totals[row.activity] ?? 0) + row.amount;
                      return totals;
                    }, {}),
                  )}
                />
                <p className="text-[11px] text-muted-foreground">
                  Grouped by recorded billing month, not payment day.
                </p>
              </>
            )}
            <Unavailable>Saved teacher/school sharing percentages are unavailable.</Unavailable>
          </ReportCard>
        </div>
        {period.mode === "year" && (
          <section className="space-y-3" aria-label="Monthly breakdown">
            <h2 className="text-[13px] font-bold text-ink">Month-by-month · {period.year}</h2>
            <p className="text-[11px] text-muted-foreground">
              — means the required dated history is unavailable, not zero.
            </p>
            <div className="overflow-x-auto rounded-[14px] border border-border bg-card">
              <table className="w-full min-w-[1100px] text-left text-[11px]">
                <thead className="bg-muted text-muted-foreground">
                  <tr>
                    {[
                      "Month",
                      "Income",
                      "Expenses",
                      "Net income",
                      "Fees collected",
                      "Pending fees",
                      "Admissions",
                      "Attendance",
                      "Students joined",
                      "Enquiries",
                      "Follow-ups",
                      "Daycare billed",
                      "Activities",
                      "Salary",
                    ].map((name) => (
                      <th key={name} scope="col" className="whitespace-nowrap px-3 py-3">
                        {name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...series, { label: "Year Total", ...report }].map((row) => (
                    <tr key={row.label} className="border-t border-border last:font-bold">
                      <th scope="row" className="whitespace-nowrap px-3 py-3">
                        {row.label}
                      </th>
                      {[
                        "—",
                        expenseStatus === "ready" ? inr(row.expenseTotal) : "—",
                        "—",
                        "—",
                        "—",
                        row.admissions.length,
                        "—",
                        row.students.length,
                        row.enquiries.length,
                        row.followUps.length,
                        inr(row.care.charges),
                        inr(row.activityTotal ?? 0),
                        "—",
                      ].map((value, index) => (
                        <td key={index} className="whitespace-nowrap px-3 py-3">
                          {value}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        <section className="space-y-2" aria-label="Expense transactions">
          <h2 className="text-[13px] font-bold text-ink">Expense transactions · {label}</h2>
          {expenseStatus === "loading" ? (
            <Unavailable>Loading expense transactions...</Unavailable>
          ) : expenseStatus === "error" ? (
            <div role="alert" className="space-y-2">
              <Unavailable>{expenseError || "Expense transactions are unavailable."}</Unavailable>
              <button
                type="button"
                onClick={() => void refreshExpenses()}
                className="text-xs font-semibold text-primary underline"
              >
                Retry
              </button>
            </div>
          ) : report.expenses.length === 0 ? (
            <Empty />
          ) : (
            <div className="record-grid gap-2">
              {report.expenses.map((row) => (
                <Card key={row.id} className="flex items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink">{row.description}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {row.date} · {row.category} · {row.method}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-expense">{inr(row.amount)}</span>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
