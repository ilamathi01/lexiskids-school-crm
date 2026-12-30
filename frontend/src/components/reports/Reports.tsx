import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Card, PageHeader } from "@/components/shell/ui";
import { inr } from "@/data/fees";
import { apiFetch, hasSessionRole } from "@/lib/session";
import { hasLocalDemoSession } from "@/lib/local-demo";
import { fetchDemoSummary } from "@/lib/dashboard-store";
import { loadDemoAttendance } from "@/lib/attendance-store";
import { summarize } from "@/lib/attendance-report";
import {
  moveDay,
  periodLabel,
  periodRange,
  reportToday,
  type ReportPeriod,
} from "@/lib/report-period";
import { ReportPeriodControls } from "./ReportPeriodControls";

type Numeric = number | string | null | undefined;

type ApiError = Error & { status?: number };

type FinancialSummary = {
  startDate?: string;
  endDate?: string;
  income?: Numeric;
  expenses?: Numeric;
  netIncome?: Numeric;
};

type AttendanceSummary = {
  startDate?: string;
  endDate?: string;
  totalRecords?: Numeric;
  statusCounts?: Record<string, Numeric>;
};

type AdmissionStudent = {
  id?: number | string;
  studentName?: string | null;
  className?: string | null;
  joiningDate?: string | null;
  admissionNumber?: string | null;
  status?: string | null;
};

type AdmissionsReport = {
  admissionCount?: Numeric;
  classCounts?: Record<string, Numeric>;
  statusCounts?: Record<string, Numeric>;
  students?: AdmissionStudent[];
};

type EnquiryCountReport = {
  enquiryCount?: Numeric;
  sourceCounts?: Record<string, Numeric>;
  stageCounts?: Record<string, Numeric>;
};

type FollowUpItem = {
  id?: number | string;
  child?: string | null;
  parent?: string | null;
  phone?: string | null;
  stage?: string | null;
  nextFollowUp?: string | null;
  followUpDone?: boolean;
};

type FollowUpHistoryItem = {
  id?: number | string;
  eventType?: string | null;
  eventAt?: string | null;
  scheduledDate?: string | null;
  childName?: string | null;
  parentName?: string | null;
  stage?: string | null;
};

type FollowUpReport = {
  pendingFollowUpCount?: Numeric;
  followUps?: FollowUpItem[];
  historyCount?: Numeric;
  history?: FollowUpHistoryItem[];
};

type ServicePayment = {
  id?: number | string;
  studentId?: number | string | null;
  amount?: Numeric;
  paymentDate?: string | null;
  paymentMethod?: string | null;
  receiptNumber?: string | null;
  description?: string | null;
  schoolShareAmount?: Numeric;
  providerShareAmount?: Numeric;
};

type ServicePaymentReport = {
  serviceType?: string;
  paymentCount?: Numeric;
  totalCollection?: Numeric;
  schoolShareTotal?: Numeric;
  providerShareTotal?: Numeric;
  payments?: ServicePayment[];
};

type FeePayment = {
  id?: number | string;
  amount?: Numeric;
  paymentDate?: string | null;
  paymentMethod?: string | null;
  receiptNumber?: string | null;
  transactionReference?: string | null;
  notes?: string | null;
  feeStructureId?: number | string | null;
  studentId?: number | string | null;
};

type FeeCollectionReport = {
  startDate?: string;
  endDate?: string;
  paymentCount?: Numeric;
  totalCollection?: Numeric;
  payments?: FeePayment[];
};

type ExpenseRecord = {
  id?: number | string;
  amount?: Numeric;
  category?: string | null;
  description?: string | null;
  expenseDate?: string | null;
  paymentMethod?: string | null;
  vendor?: string | null;
};

type ExpenseReport = {
  startDate?: string;
  endDate?: string;
  expenseCount?: Numeric;
  totalExpenses?: Numeric;
  expenses?: ExpenseRecord[];
};

type ExpenseBreakdown = {
  startDate?: string;
  endDate?: string;
  totalExpenses?: Numeric;
  categoryBreakdown?: Record<string, Numeric>;
};

type FeeRecord = {
  id?: number | string;
  studentId?: number | string | null;
  feeType?: string | null;
  termOrMonth?: string | null;
  totalAmount?: Numeric;
  discount?: Numeric;
  paidAmount?: Numeric;
  dueDate?: string | null;
  status?: string | null;
};

type PendingFeesReport = {
  pendingFeeCount?: Numeric;
  totalPendingAmount?: Numeric;
  fees?: FeeRecord[];
};

type SalaryRecord = {
  id?: number | string;
  staffId?: number | string | null;
  month?: string | null;
  year?: number | null;
  netSalary?: Numeric;
  paymentStatus?: string | null;
  paymentDate?: string | null;
};

type SalaryReport = {
  year?: number;
  month?: number;
  staffSalaryRecords?: Numeric;
  totalNetSalary?: Numeric;
  salaries?: SalaryRecord[];
};

type SalaryCollection = {
  records: SalaryRecord[];
  totalNetSalary: number;
};

const toneClasses = {
  primary: "bg-primary-soft text-primary",
  income: "bg-income-soft text-income",
  pending: "bg-pending-soft text-pending",
  expense: "bg-expense-soft text-expense",
  activity: "bg-activity-soft text-activity",
};

type Tone = keyof typeof toneClasses;

async function getJson<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await apiFetch(path, {
    method: "GET",
    signal,
  });

  if (!response.ok) {
    const error = new Error(`Report request failed (${response.status})`) as ApiError;
    error.status = response.status;
    throw error;
  }

  return (await response.json()) as T;
}

function asNumber(value: Numeric): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function displayNumber(value: Numeric): string {
  return asNumber(value).toLocaleString("en-IN");
}

function displayMoney(value: Numeric): string {
  return inr(asNumber(value));
}

function reportQueryRange(period: ReportPeriod) {
  const range = periodRange(period);

  // periodRange() uses an exclusive end date. ReportController accepts
  // an inclusive end date, so convert it before calling the backend.
  return {
    startDate: range.start,
    endDate: moveDay(range.end, -1),
  };
}

function dateParams(startDate: string, endDate: string) {
  const params = new URLSearchParams({ startDate, endDate });
  return params.toString();
}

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
      className={`grid gap-2 ${
        items.length >= 4
          ? "grid-cols-2 sm:grid-cols-4"
          : items.length === 3
            ? "grid-cols-3"
            : "grid-cols-2"
      }`}
    >
      {items.map(([label, value, tone]) => (
        <div
          key={label}
          className={`min-w-0 rounded-[12px] px-2 py-2 text-center ${toneClasses[tone]}`}
        >
          <p className="break-words text-[13px] font-bold">{value}</p>
          <p className="text-[10px] font-semibold">{label}</p>
        </div>
      ))}
    </div>
  );
}

function Bars({
  rows,
  money = false,
  tone = "primary",
}: {
  rows: [string, number][];
  money?: boolean;
  tone?: Tone;
}) {
  const positiveRows = rows.filter(([, value]) => value > 0);

  if (positiveRows.length === 0) return <Empty />;

  const max = Math.max(1, ...positiveRows.map(([, value]) => value));
  const barClass =
    tone === "expense"
      ? "bg-expense"
      : tone === "income"
        ? "bg-income"
        : tone === "pending"
          ? "bg-pending"
          : tone === "activity"
            ? "bg-activity"
            : "bg-primary";

  return (
    <div className="space-y-2">
      {positiveRows.map(([label, value]) => (
        <div
          key={label}
          className="grid grid-cols-[minmax(76px,100px)_minmax(0,1fr)_auto] items-center gap-2 text-[11px]"
        >
          <span className="truncate text-muted-foreground" title={label}>
            {label}
          </span>
          <span className="h-2 overflow-hidden rounded-full bg-muted">
            <span
              className={`block h-2 rounded-full ${barClass}`}
              style={{ width: `${Math.max(2, (value / max) * 100)}%` }}
            />
          </span>
          <span className="text-right font-semibold text-ink">
            {money ? inr(value) : value.toLocaleString("en-IN")}
          </span>
        </div>
      ))}
    </div>
  );
}

function Empty() {
  return <p className="py-2 text-[11px] text-muted-foreground">No records for this period.</p>;
}

function Loading() {
  return (
    <p className="py-2 text-[11px] text-muted-foreground" role="status">
      Loading report data...
    </p>
  );
}

function QueryError({ error }: { error: Error }) {
  const status = (error as ApiError).status;
  const message =
    status === 403
      ? "Your account does not have permission to view this report."
      : status === 401
        ? "Your session has expired. Sign in again."
        : error.message || "Unable to load this report.";

  return (
    <p className="py-2 text-[11px] text-expense" role="alert">
      {message}
    </p>
  );
}

function RecordLine({
  title,
  subtitle,
  amount,
}: {
  title: string;
  subtitle: string;
  amount: Numeric;
}) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 border-t border-border py-2 first:border-0">
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold text-ink">{title}</p>
        <p className="truncate text-[11px] text-muted-foreground">{subtitle}</p>
      </div>
      <span className="shrink-0 text-xs font-bold text-ink">{displayMoney(amount)}</span>
    </div>
  );
}

function normalizeStatusCounts(
  counts: Record<string, Numeric> | undefined,
): Record<string, number> {
  const normalized: Record<string, number> = {};
  for (const [status, count] of Object.entries(counts ?? {})) {
    normalized[status.trim().toUpperCase()] = asNumber(count);
  }
  return normalized;
}

export function ReportsModule({ demo: demoProp }: { demo?: boolean } = {}) {
  const isDemo = Boolean(demoProp) || hasLocalDemoSession();
  const queryClient = useQueryClient();
  const [today] = useState(() => reportToday());
  const [period, setPeriod] = useState<ReportPeriod>(() => ({
    mode: "month",
    date: today,
    month: Number(today.slice(5, 7)) - 1,
    year: Number(today.slice(0, 4)),
  }));

  const isAdmin = isDemo || hasSessionRole("ADMIN");
  const isOffice = hasSessionRole("OFFICE");
  const canViewFinancialReports = isDemo || isAdmin || isOffice;
  const liveReportsEnabled = !isDemo && canViewFinancialReports;

  // Authenticated SSE: native EventSource cannot attach the application's JWT.
  useEffect(() => {
    if (isDemo || (!canViewFinancialReports && !hasSessionRole("TEACHER"))) return;
    const controller = new AbortController();
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    const pause = () =>
      new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, 3000);
        controller.signal.addEventListener(
          "abort",
          () => {
            window.clearTimeout(timer);
            resolve();
          },
          { once: true },
        );
      });
    const connect = async () => {
      while (!controller.signal.aborted) {
        try {
          const response = await apiFetch("/api/reports/events", {
            method: "GET",
            headers: { Accept: "text/event-stream" },
            signal: controller.signal,
          });
          if (response.status === 401 || response.status === 403) return;
          if (!response.ok || !response.body)
            throw new Error(`SSE connection failed (${response.status})`);
          reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          while (!controller.signal.aborted) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const blocks = buffer.split(/\r?\n\r?\n/);
            buffer = blocks.pop() ?? "";
            for (const block of blocks) {
              if (block.split(/\r?\n/).some((line) => line.trim() === "event: reports-updated")) {
                void queryClient.invalidateQueries({ queryKey: ["reports"] });
              }
            }
          }
        } catch {
          if (controller.signal.aborted) return;
          // Report queries remain functional when the streaming connection is unavailable.
        } finally {
          try {
            await reader?.cancel();
          } catch {
            /* already closed */
          }
          reader = undefined;
        }
        await pause();
      }
    };
    void connect();
    return () => {
      controller.abort();
      void reader?.cancel();
    };
  }, [canViewFinancialReports, queryClient]);

  useEffect(() => {
    const refreshFinancialReports = () => {
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
    };

    const events = ["lexis-fees-updated", "lexis-expenses-updated"];
    events.forEach((eventName) => {
      window.addEventListener(eventName, refreshFinancialReports);
    });

    return () => {
      events.forEach((eventName) => {
        window.removeEventListener(eventName, refreshFinancialReports);
      });
    };
  }, [queryClient]);

  const { startDate, endDate } = useMemo(() => reportQueryRange(period), [period]);
  const rangeQuery = dateParams(startDate, endDate);

  const attendanceQuery = useQuery({
    queryKey: ["reports", "attendance-summary", startDate, endDate],
    queryFn: ({ signal }) =>
      getJson<AttendanceSummary>(`/api/reports/attendance/summary?${rangeQuery}`, signal),
    enabled: !isDemo,
    staleTime: 30_000,
    retry: false,
  });

  const admissionsQuery = useQuery({
    queryKey: ["reports", "admissions", startDate, endDate],
    queryFn: ({ signal }) =>
      getJson<AdmissionsReport>(`/api/reports/admissions?${rangeQuery}`, signal),
    enabled: liveReportsEnabled,
    staleTime: 30_000,
    retry: false,
  });

  const enquirySourcesQuery = useQuery({
    queryKey: ["reports", "enquiry-sources", startDate, endDate],
    queryFn: ({ signal }) =>
      getJson<EnquiryCountReport>(`/api/reports/enquiries/sources?${rangeQuery}`, signal),
    enabled: liveReportsEnabled,
    staleTime: 30_000,
    retry: false,
  });

  const enquiryStagesQuery = useQuery({
    queryKey: ["reports", "enquiry-stages", startDate, endDate],
    queryFn: ({ signal }) =>
      getJson<EnquiryCountReport>(`/api/reports/enquiries/stages?${rangeQuery}`, signal),
    enabled: liveReportsEnabled,
    staleTime: 30_000,
    retry: false,
  });

  const followUpsQuery = useQuery({
    queryKey: ["reports", "follow-ups", startDate, endDate],
    queryFn: ({ signal }) =>
      getJson<FollowUpReport>(`/api/reports/enquiries/follow-ups?${rangeQuery}`, signal),
    enabled: liveReportsEnabled,
    staleTime: 30_000,
    retry: false,
  });

  const daycarePaymentsQuery = useQuery({
    queryKey: ["reports", "service-payments", "DAYCARE", startDate, endDate],
    queryFn: ({ signal }) =>
      getJson<ServicePaymentReport>(
        `/api/reports/service-payments?serviceType=DAYCARE&${rangeQuery}`,
        signal,
      ),
    enabled: liveReportsEnabled,
    staleTime: 30_000,
    retry: false,
  });

  const activityPaymentsQuery = useQuery({
    queryKey: ["reports", "service-payments", "EXTRA_CURRICULAR", startDate, endDate],
    queryFn: ({ signal }) =>
      getJson<ServicePaymentReport>(
        `/api/reports/service-payments?serviceType=EXTRA_CURRICULAR&${rangeQuery}`,
        signal,
      ),
    enabled: liveReportsEnabled,
    staleTime: 30_000,
    retry: false,
  });

  const summaryQuery = useQuery({
    queryKey: ["reports", "summary", startDate, endDate],
    queryFn: ({ signal }) =>
      getJson<FinancialSummary>(`/api/reports/summary?${rangeQuery}`, signal),
    enabled: liveReportsEnabled,
    staleTime: 30_000,
    retry: false,
  });

  const feeCollectionQuery = useQuery({
    queryKey: ["reports", "fee-collection", startDate, endDate],
    queryFn: ({ signal }) =>
      getJson<FeeCollectionReport>(`/api/reports/fee-collection?${rangeQuery}`, signal),
    enabled: liveReportsEnabled,
    staleTime: 30_000,
    retry: false,
  });

  const expensesQuery = useQuery({
    queryKey: ["reports", "expenses", startDate, endDate],
    queryFn: ({ signal }) => getJson<ExpenseReport>(`/api/reports/expenses?${rangeQuery}`, signal),
    enabled: liveReportsEnabled,
    staleTime: 30_000,
    retry: false,
  });

  const expenseBreakdownQuery = useQuery({
    queryKey: ["reports", "expense-breakdown", startDate, endDate],
    queryFn: ({ signal }) =>
      getJson<ExpenseBreakdown>(`/api/reports/expenses/breakdown?${rangeQuery}`, signal),
    enabled: liveReportsEnabled,
    staleTime: 30_000,
    retry: false,
  });

  const pendingFeesQuery = useQuery({
    queryKey: ["reports", "pending-fees"],
    queryFn: ({ signal }) => getJson<PendingFeesReport>("/api/reports/pending-fees", signal),
    enabled: liveReportsEnabled,
    staleTime: 30_000,
    retry: false,
  });

  const salaryQuery = useQuery({
    queryKey: ["reports", "salary", period.mode, period.year, period.month, period.date],
    queryFn: async ({ signal }): Promise<SalaryCollection> => {
      const months =
        period.mode === "year"
          ? Array.from({ length: 12 }, (_, index) => index + 1)
          : [period.mode === "day" ? Number(period.date.slice(5, 7)) : period.month + 1];

      const reports = await Promise.all(
        months.map((month) =>
          getJson<SalaryReport>(`/api/reports/salary?year=${period.year}&month=${month}`, signal),
        ),
      );

      const records = reports.flatMap((report) => report.salaries ?? []);
      const totalNetSalary = reports.reduce(
        (total, report) => total + asNumber(report.totalNetSalary),
        0,
      );

      return { records, totalNetSalary };
    },
    enabled: liveReportsEnabled,
    staleTime: 30_000,
    retry: false,
  });

  const demoSummaryQuery = useQuery({
    queryKey: ["reports", "demo-summary", today, startDate, endDate],
    queryFn: async ({ signal }) => {
      const demoData = await fetchDemoSummary(today, signal);
      const periodRangeObj = periodRange(period);
      const att = loadDemoAttendance().filter(
        (r) => r.date >= periodRangeObj.start && r.date < periodRangeObj.end,
      );
      return { demoData, attendanceSummary: summarize(att), attendanceTotal: att.length };
    },
    enabled: isDemo,
  });

  const attendanceCounts = normalizeStatusCounts(attendanceQuery.data?.statusCounts);

  const expenseCategoryRows = Object.entries(expenseBreakdownQuery.data?.categoryBreakdown ?? {})
    .map(([category, amount]) => [category, asNumber(amount)] as [string, number])
    .sort((a, b) => b[1] - a[1]);

  const paidSalary = (salaryQuery.data?.records ?? [])
    .filter((row) => row.paymentStatus?.trim().toUpperCase() === "PAID")
    .reduce((total, row) => total + asNumber(row.netSalary), 0);

  const pendingSalary = (salaryQuery.data?.records ?? [])
    .filter((row) => row.paymentStatus?.trim().toUpperCase() !== "PAID")
    .reduce((total, row) => total + asNumber(row.netSalary), 0);

  const salaryLabel =
    period.mode === "year"
      ? `Salary · ${period.year}`
      : `Salary · ${period.mode === "day" ? period.date.slice(0, 7) : `${period.year}-${String(period.month + 1).padStart(2, "0")}`}`;

  const futurePeriod = startDate > today;

  if (isDemo) {
    const d = demoSummaryQuery.data?.demoData;
    const att = demoSummaryQuery.data?.attendanceSummary;
    return (
      <>
        <PageHeader title="Reports" />
        <div className="page-content space-y-3 pt-3">
          <ReportPeriodControls period={period} today={today} onChange={setPeriod} />
          <p className="text-[11px] text-muted-foreground">
            Demo reports are calculated from your browser-local demo records.
          </p>
          <div className="record-grid gap-3" data-testid="report-cards">
            <ReportCard title={`Income vs expenses · ${periodLabel(period)}`}>
              <Stats
                items={[
                  ["Income", displayMoney(d?.finance.monthIncome), "income"],
                  ["Expenses", displayMoney(d?.monthExpenses), "expense"],
                  ["Net income", displayMoney(d?.finance.netIncome), "primary"],
                ]}
              />
            </ReportCard>
            <ReportCard title={`Attendance · ${periodLabel(period)}`}>
              <Stats
                items={[
                  ["Present", displayNumber(att?.Present ?? 0), "income"],
                  ["Absent", displayNumber(att?.Absent ?? 0), "pending"],
                  ["Leave", displayNumber(att?.Leave ?? 0), "expense"],
                  ["Late", displayNumber(att?.Late ?? 0), "activity"],
                ]}
              />
            </ReportCard>
            <ReportCard title="Admissions & Fees (demo)">
              <Stats
                items={[
                  ["Enquiries", displayNumber(d?.newEnquiries), "primary"],
                  ["Admissions", displayNumber(d?.admissions), "income"],
                  ["Pending fees", displayMoney(d?.finance.pendingFees), "pending"],
                ]}
              />
            </ReportCard>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Reports" />

      <div className="page-content space-y-3 pt-3">
        <ReportPeriodControls period={period} today={today} onChange={setPeriod} />

        <p className="text-[11px] text-muted-foreground">
          Report figures are loaded from the authenticated backend APIs. The selected end date is
          included in each date-range report.
        </p>

        {futurePeriod && (
          <p className="text-[11px] text-muted-foreground" role="status">
            This is a future period. Completed collections, expenses and attendance may not yet
            exist.
          </p>
        )}

        <div className="record-grid gap-3" data-testid="report-cards">
          <ReportCard title={`Income vs expenses · ${periodLabel(period)}`}>
            {!canViewFinancialReports ? (
              <p className="text-[11px] text-muted-foreground">
                Financial reports are restricted to ADMIN and OFFICE roles.
              </p>
            ) : summaryQuery.isPending ? (
              <Loading />
            ) : summaryQuery.isError ? (
              <QueryError error={summaryQuery.error} />
            ) : (
              <Stats
                items={[
                  ["Income", displayMoney(summaryQuery.data?.income), "income"],
                  ["Expenses", displayMoney(summaryQuery.data?.expenses), "expense"],
                  ["Net income", displayMoney(summaryQuery.data?.netIncome), "primary"],
                ]}
              />
            )}
          </ReportCard>

          <ReportCard title={`Attendance · ${periodLabel(period)}`}>
            {attendanceQuery.isPending ? (
              <Loading />
            ) : attendanceQuery.isError ? (
              <QueryError error={attendanceQuery.error} />
            ) : (
              <>
                <Stats
                  items={[
                    ["Present", displayNumber(attendanceCounts["PRESENT"]), "income"],
                    ["Absent", displayNumber(attendanceCounts["ABSENT"]), "pending"],
                    ["Leave", displayNumber(attendanceCounts["LEAVE"]), "expense"],
                    ["Late", displayNumber(attendanceCounts["LATE"]), "activity"],
                  ]}
                />
                <p className="text-[11px] text-muted-foreground">
                  Total attendance records:{" "}
                  <strong className="text-ink">
                    {displayNumber(attendanceQuery.data?.totalRecords)}
                  </strong>
                </p>
              </>
            )}
          </ReportCard>

          {canViewFinancialReports && (
            <>
              <ReportCard title={`Admissions · ${periodLabel(period)}`}>
                {admissionsQuery.isPending ? (
                  <Loading />
                ) : admissionsQuery.isError ? (
                  <QueryError error={admissionsQuery.error} />
                ) : (
                  <>
                    <Stats
                      items={[
                        [
                          "Admissions",
                          displayNumber(admissionsQuery.data?.admissionCount),
                          "primary",
                        ],
                        [
                          "Classes",
                          String(Object.keys(admissionsQuery.data?.classCounts ?? {}).length),
                          "activity",
                        ],
                      ]}
                    />
                    <Bars
                      rows={Object.entries(admissionsQuery.data?.classCounts ?? {}).map(
                        ([label, count]) => [label, asNumber(count)] as [string, number],
                      )}
                    />
                    {(admissionsQuery.data?.students ?? []).length > 0 && (
                      <div className="max-h-48 overflow-y-auto">
                        {(admissionsQuery.data?.students ?? []).map((student, index) => (
                          <div
                            key={student.id ?? `${student.admissionNumber}-${index}`}
                            className="border-t border-border py-2 first:border-0"
                          >
                            <p className="text-xs font-semibold text-ink">
                              {student.studentName || "Unnamed student"}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {[
                                student.admissionNumber,
                                student.className,
                                student.joiningDate,
                                student.status,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </ReportCard>

              <ReportCard title={`Enquiry sources · ${periodLabel(period)}`}>
                {enquirySourcesQuery.isPending ? (
                  <Loading />
                ) : enquirySourcesQuery.isError ? (
                  <QueryError error={enquirySourcesQuery.error} />
                ) : (
                  <>
                    <Stats
                      items={[
                        [
                          "Enquiries",
                          displayNumber(enquirySourcesQuery.data?.enquiryCount),
                          "primary",
                        ],
                      ]}
                    />
                    <Bars
                      rows={Object.entries(enquirySourcesQuery.data?.sourceCounts ?? {}).map(
                        ([label, count]) => [label, asNumber(count)] as [string, number],
                      )}
                    />
                  </>
                )}
              </ReportCard>

              <ReportCard title={`Enquiry pipeline · ${periodLabel(period)}`}>
                {enquiryStagesQuery.isPending ? (
                  <Loading />
                ) : enquiryStagesQuery.isError ? (
                  <QueryError error={enquiryStagesQuery.error} />
                ) : (
                  <>
                    <Stats
                      items={[
                        [
                          "Enquiries",
                          displayNumber(enquiryStagesQuery.data?.enquiryCount),
                          "primary",
                        ],
                      ]}
                    />
                    <Bars
                      rows={Object.entries(enquiryStagesQuery.data?.stageCounts ?? {}).map(
                        ([label, count]) => [label, asNumber(count)] as [string, number],
                      )}
                    />
                  </>
                )}
              </ReportCard>

              <ReportCard title={`Scheduled follow-ups · ${periodLabel(period)}`}>
                {followUpsQuery.isPending ? (
                  <Loading />
                ) : followUpsQuery.isError ? (
                  <QueryError error={followUpsQuery.error} />
                ) : (
                  <>
                    <Stats
                      items={[
                        [
                          "Pending follow-ups",
                          displayNumber(followUpsQuery.data?.pendingFollowUpCount),
                          "pending",
                        ],
                      ]}
                    />
                    {(followUpsQuery.data?.followUps ?? []).length === 0 ? (
                      <Empty />
                    ) : (
                      <div className="max-h-64 overflow-y-auto">
                        {(followUpsQuery.data?.followUps ?? []).map((item, index) => (
                          <div
                            key={item.id ?? index}
                            className="border-t border-border py-2 first:border-0"
                          >
                            <p className="text-xs font-semibold text-ink">
                              {item.child || "Unnamed enquiry"}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {[item.parent, item.phone, item.stage, item.nextFollowUp]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </ReportCard>

              <ReportCard title={`Follow-up activity history · ${periodLabel(period)}`}>
                {followUpsQuery.isPending ? (
                  <Loading />
                ) : followUpsQuery.isError ? (
                  <QueryError error={followUpsQuery.error} />
                ) : (followUpsQuery.data?.history ?? []).length === 0 ? (
                  <Empty />
                ) : (
                  <div className="max-h-64 overflow-y-auto">
                    {(followUpsQuery.data?.history ?? []).map((item, index) => (
                      <div
                        key={item.id ?? index}
                        className="border-t border-border py-2 first:border-0"
                      >
                        <p className="text-xs font-semibold text-ink">
                          {item.eventType || "FOLLOW-UP"} · {item.childName || "Enquiry"}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {[
                            item.eventAt?.replace("T", " "),
                            item.scheduledDate,
                            item.parentName,
                            item.stage,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </ReportCard>
            </>
          )}

          {canViewFinancialReports && (
            <>
              <ReportCard title={`Daycare revenue · ${periodLabel(period)}`}>
                {daycarePaymentsQuery.isPending ? (
                  <Loading />
                ) : daycarePaymentsQuery.isError ? (
                  <QueryError error={daycarePaymentsQuery.error} />
                ) : (
                  <>
                    <Stats
                      items={[
                        [
                          "Collected",
                          displayMoney(daycarePaymentsQuery.data?.totalCollection),
                          "income",
                        ],
                        [
                          "Payments",
                          displayNumber(daycarePaymentsQuery.data?.paymentCount),
                          "primary",
                        ],
                      ]}
                    />
                    {(daycarePaymentsQuery.data?.payments ?? []).length === 0 ? (
                      <Empty />
                    ) : (
                      <div className="max-h-64 overflow-y-auto">
                        {(daycarePaymentsQuery.data?.payments ?? []).map((payment, index) => (
                          <RecordLine
                            key={payment.id ?? index}
                            title={payment.description || `Student #${payment.studentId ?? "—"}`}
                            subtitle={[
                              payment.paymentDate?.replace("T", " "),
                              payment.paymentMethod,
                              payment.receiptNumber ? `Receipt ${payment.receiptNumber}` : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                            amount={payment.amount}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}
              </ReportCard>

              <ReportCard title={`Extra-curricular revenue sharing · ${periodLabel(period)}`}>
                {activityPaymentsQuery.isPending ? (
                  <Loading />
                ) : activityPaymentsQuery.isError ? (
                  <QueryError error={activityPaymentsQuery.error} />
                ) : (
                  <>
                    <Stats
                      items={[
                        [
                          "Collected",
                          displayMoney(activityPaymentsQuery.data?.totalCollection),
                          "primary",
                        ],
                        [
                          "School share",
                          displayMoney(activityPaymentsQuery.data?.schoolShareTotal),
                          "income",
                        ],
                        [
                          "Provider share",
                          displayMoney(activityPaymentsQuery.data?.providerShareTotal),
                          "activity",
                        ],
                      ]}
                    />
                    {(activityPaymentsQuery.data?.payments ?? []).length === 0 ? (
                      <Empty />
                    ) : (
                      <div className="max-h-64 overflow-y-auto">
                        {(activityPaymentsQuery.data?.payments ?? []).map((payment, index) => (
                          <RecordLine
                            key={payment.id ?? index}
                            title={payment.description || `Student #${payment.studentId ?? "—"}`}
                            subtitle={[
                              payment.paymentDate?.replace("T", " "),
                              payment.paymentMethod,
                              `School ${displayMoney(payment.schoolShareAmount)}`,
                              `Provider ${displayMoney(payment.providerShareAmount)}`,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                            amount={payment.amount}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}
              </ReportCard>

              <ReportCard title={`Fee collection · ${periodLabel(period)}`}>
                {feeCollectionQuery.isPending ? (
                  <Loading />
                ) : feeCollectionQuery.isError ? (
                  <QueryError error={feeCollectionQuery.error} />
                ) : (
                  <>
                    <Stats
                      items={[
                        [
                          "Collected",
                          displayMoney(feeCollectionQuery.data?.totalCollection),
                          "income",
                        ],
                        [
                          "Payments",
                          displayNumber(feeCollectionQuery.data?.paymentCount),
                          "primary",
                        ],
                      ]}
                    />
                    {(feeCollectionQuery.data?.payments ?? []).length === 0 ? (
                      <Empty />
                    ) : (
                      <div className="max-h-64 overflow-y-auto">
                        {(feeCollectionQuery.data?.payments ?? []).map((payment, index) => (
                          <RecordLine
                            key={payment.id ?? `${payment.paymentDate}-${index}`}
                            title={`Student #${payment.studentId ?? "—"}`}
                            subtitle={[
                              payment.paymentDate?.replace("T", " ") ?? "Date unavailable",
                              payment.paymentMethod ?? "Method unavailable",
                              payment.receiptNumber ? `Receipt ${payment.receiptNumber}` : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                            amount={payment.amount}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}
              </ReportCard>

              <ReportCard title="Pending fees · all time">
                {pendingFeesQuery.isPending ? (
                  <Loading />
                ) : pendingFeesQuery.isError ? (
                  <QueryError error={pendingFeesQuery.error} />
                ) : (
                  <>
                    <Stats
                      items={[
                        [
                          "Pending amount",
                          displayMoney(pendingFeesQuery.data?.totalPendingAmount),
                          "pending",
                        ],
                        [
                          "Fee records",
                          displayNumber(pendingFeesQuery.data?.pendingFeeCount),
                          "primary",
                        ],
                      ]}
                    />
                    {(pendingFeesQuery.data?.fees ?? []).length === 0 ? (
                      <Empty />
                    ) : (
                      <div className="max-h-64 overflow-y-auto">
                        {(pendingFeesQuery.data?.fees ?? []).map((fee, index) => (
                          <RecordLine
                            key={fee.id ?? `${fee.studentId}-${index}`}
                            title={`Student #${fee.studentId ?? "—"} · ${fee.feeType ?? "Fee"}`}
                            subtitle={
                              [
                                fee.termOrMonth,
                                fee.dueDate ? `Due ${fee.dueDate}` : null,
                                fee.status,
                              ]
                                .filter(Boolean)
                                .join(" · ") || "Outstanding balance"
                            }
                            amount={
                              asNumber(fee.totalAmount) -
                              asNumber(fee.discount) -
                              asNumber(fee.paidAmount)
                            }
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}
              </ReportCard>

              <ReportCard title={`Expenses · ${periodLabel(period)}`}>
                {expensesQuery.isPending ? (
                  <Loading />
                ) : expensesQuery.isError ? (
                  <QueryError error={expensesQuery.error} />
                ) : (
                  <>
                    <Stats
                      items={[
                        [
                          "Total expenses",
                          displayMoney(expensesQuery.data?.totalExpenses),
                          "expense",
                        ],
                        [
                          "Transactions",
                          displayNumber(expensesQuery.data?.expenseCount),
                          "primary",
                        ],
                      ]}
                    />
                    {(expensesQuery.data?.expenses ?? []).length === 0 ? (
                      <Empty />
                    ) : (
                      <div className="max-h-64 overflow-y-auto">
                        {(expensesQuery.data?.expenses ?? []).map((expense, index) => (
                          <RecordLine
                            key={expense.id ?? `${expense.expenseDate}-${index}`}
                            title={
                              expense.description?.trim() || expense.category?.trim() || "Expense"
                            }
                            subtitle={[
                              expense.expenseDate,
                              expense.category,
                              expense.vendor,
                              expense.paymentMethod,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                            amount={expense.amount}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}
              </ReportCard>

              <ReportCard title={`Expense breakdown · ${periodLabel(period)}`}>
                {expenseBreakdownQuery.isPending ? (
                  <Loading />
                ) : expenseBreakdownQuery.isError ? (
                  <QueryError error={expenseBreakdownQuery.error} />
                ) : (
                  <>
                    <Stats
                      items={[
                        [
                          "Total",
                          displayMoney(expenseBreakdownQuery.data?.totalExpenses),
                          "expense",
                        ],
                        ["Categories", String(expenseCategoryRows.length), "primary"],
                      ]}
                    />
                    <Bars rows={expenseCategoryRows} money tone="expense" />
                  </>
                )}
              </ReportCard>

              <ReportCard title={salaryLabel}>
                {salaryQuery.isPending ? (
                  <Loading />
                ) : salaryQuery.isError ? (
                  <QueryError error={salaryQuery.error} />
                ) : (
                  <>
                    <Stats
                      items={[
                        ["Net payable", displayMoney(salaryQuery.data?.totalNetSalary), "primary"],
                        ["Paid", displayMoney(paidSalary), "income"],
                        ["Pending", displayMoney(pendingSalary), "pending"],
                      ]}
                    />
                    {(salaryQuery.data?.records ?? []).length === 0 ? (
                      <Empty />
                    ) : (
                      <div className="max-h-64 overflow-y-auto">
                        {(salaryQuery.data?.records ?? []).map((salary, index) => (
                          <RecordLine
                            key={salary.id ?? `${salary.staffId}-${index}`}
                            title={`Staff #${salary.staffId ?? "—"}`}
                            subtitle={[
                              salary.month,
                              salary.year,
                              salary.paymentStatus,
                              salary.paymentDate ? `Paid ${salary.paymentDate}` : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                            amount={salary.netSalary}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}
              </ReportCard>
            </>
          )}
        </div>
      </div>
    </>
  );
}
