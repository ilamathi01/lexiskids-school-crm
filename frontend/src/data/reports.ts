import { initialStudents, classes, type Student } from "./students";
import { initialEnquiries, sources, stages, type Enquiry } from "./enquiries";
import { initialExpenses, type Expense } from "./staff";
import {
  initialActivityPayments,
  daycareLogs,
  daycareBill,
  type ActivityPayment,
  type DaycareDay,
} from "./fees";
import {
  inRange,
  periodRange,
  reportMonths,
  reportToday,
  type ReportPeriod,
} from "@/lib/report-period";
import { careTotals, type CareVisit } from "@/lib/daycare-store";

type DaycareLog = { studentId: string; name: string; days: DaycareDay[] };
export type ReportSources = {
  students: Student[];
  enquiries: Enquiry[];
  expenses: Expense[];
  activities: ActivityPayment[];
  daycare: DaycareLog[];
  careVisits?: CareVisit[];
};
export const reportSources: ReportSources = {
  students: initialStudents,
  enquiries: initialEnquiries,
  expenses: initialExpenses,
  activities: initialActivityPayments,
  daycare: daycareLogs,
};
const sum = <T>(rows: T[], amount: (row: T) => number) =>
  rows.reduce((total, row) => total + amount(row), 0);
const studentJoinDate = (value: string) => value.split("/").reverse().join("-");
// Existing daycare fixtures explicitly contain October 2026 logs, not transaction dates.
function daycareDate(value: string) {
  const match = /^(\d{2}) Oct$/.exec(value);
  return match ? `2026-10-${match[1]}` : "";
}
function activityPeriod(value: string) {
  const [month, year] = value.split(" ");
  const index = reportMonths.findIndex((name) => name.slice(0, 3) === month);
  return index < 0 ? null : { year: Number(year), month: index };
}

export function aggregateReports(
  period: ReportPeriod,
  data: ReportSources = reportSources,
  today = reportToday(),
) {
  const range = periodRange(period);
  const expenses = data.expenses.filter((row) => inRange(row.date, range));
  const students = data.students.filter((row) => inRange(studentJoinDate(row.joined), range));
  const enquiries = data.enquiries.filter((row) => inRange(row.enquiryDate, range));
  const admissions = data.enquiries.filter(
    (row) => row.stage === "Admission" && row.admission && inRange(row.admission.date, range),
  );
  const followUps = data.enquiries.filter((row) => inRange(row.nextFollowUp, range));
  const daycare = data.daycare
    .map((row) => {
      const days = row.days.filter((day) => inRange(daycareDate(day.date), range));
      return { ...row, days, total: daycareBill(days).total };
    })
    .filter((row) => row.days.length > 0);
  // These records have a billing month, but no payment day. Never assign them an invented day.
  const activities =
    period.mode === "day"
      ? []
      : data.activities.filter((row) => {
          const month = activityPeriod(row.month);
          if (!month) return false;
          const activityRange = periodRange({ ...period, mode: "month", ...month });
          return activityRange.start >= range.start && activityRange.end <= range.end;
        });
  return {
    care: careTotals(data.careVisits ?? [], range),
    range,
    expenses,
    students,
    enquiries,
    admissions,
    followUps,
    daycare,
    activities,
    expenseTotal: sum(expenses, (row) => row.amount),
    expenseCategories: Object.entries(
      expenses.reduce<Record<string, number>>((totals, row) => {
        totals[row.category] = (totals[row.category] ?? 0) + row.amount;
        return totals;
      }, {}),
    ).sort((a, b) => b[1] - a[1]),
    studentsByClass: classes.map((name): [string, number] => [
      name,
      students.filter((row) => row.className === name).length,
    ]),
    enquiriesBySource: sources.map((name): [string, number] => [
      name,
      enquiries.filter((row) => row.source === name).length,
    ]),
    enquiriesByStage: stages.map((name): [string, number] => [
      name,
      enquiries.filter((row) => row.stage === name).length,
    ]),
    followUpDue: followUps.filter((row) => !row.followUpDone && row.nextFollowUp >= today).length,
    followUpOverdue: followUps.filter((row) => !row.followUpDone && row.nextFollowUp < today)
      .length,
    followUpCompleted: followUps.filter((row) => row.followUpDone).length,
    daycareTotal: sum(daycare, (row) => row.total),
    activityTotal: period.mode === "day" ? null : sum(activities, (row) => row.amount),
  };
}

export function reportSeries(period: ReportPeriod, data: ReportSources = reportSources) {
  if (period.mode === "year")
    return reportMonths.map((label, month) => ({
      label,
      ...aggregateReports({ ...period, mode: "month", month }, data),
    }));
  if (period.mode === "day")
    return [{ label: period.date.slice(8), ...aggregateReports(period, data) }];
  const { end } = periodRange(period);
  const days = new Date(`${end}T00:00:00Z`);
  days.setUTCDate(0);
  return Array.from({ length: days.getUTCDate() }, (_, index) => {
    const day = String(index + 1).padStart(2, "0");
    return {
      label: day,
      ...aggregateReports(
        {
          ...period,
          mode: "day",
          date: `${period.year}-${String(period.month + 1).padStart(2, "0")}-${day}`,
        },
        data,
      ),
    };
  });
}
