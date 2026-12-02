import type { Student } from "@/data/students";
import type { Expense } from "@/data/staff";
import type { AttendanceRecord } from "@/lib/attendance-store";
import type { CalendarEvent } from "@/lib/calendar-events";

export const demoStudents: Student[] = [
  {
    id: "DEMO-STUDENT-1",
    name: "Aanya Sharma",
    className: "LKG",
    dob: "2021-04-12",
    joined: "2026-06-10",
    parent: "Priya Sharma",
    phone: "+91 98765 43210",
    whatsapp: "+91 98765 43210",
    emergency: "+91 98765 43211",
    status: "Active",
    documents: [],
    activities: ["Drawing"],
    daycare: true,
  },
  {
    id: "DEMO-STUDENT-2",
    name: "Vivaan Iyer",
    className: "UKG",
    dob: "2020-09-22",
    joined: "2026-05-08",
    parent: "Rajesh Iyer",
    phone: "+91 98765 43820",
    whatsapp: "+91 98765 43820",
    emergency: "+91 98765 43821",
    status: "Active",
    documents: [],
    activities: ["Chess"],
    daycare: false,
  },
];

export const demoExpenses: Expense[] = [
  {
    id: "DEMO-EXPENSE-1",
    date: "2026-12-01",
    category: "Snacks",
    amount: 2450,
    description: "Demo weekly snacks",
    vendor: "Demo Supplies",
    method: "UPI",
    billName: "",
    notes: "Local demo only",
  },
  {
    id: "DEMO-EXPENSE-2",
    date: "2026-11-28",
    category: "Stationery",
    amount: 1820,
    description: "Demo classroom stationery",
    vendor: "Demo Stationers",
    method: "Cash",
    billName: "",
    notes: "Local demo only",
  },
];

export const demoAttendance: AttendanceRecord[] = demoStudents.map((student) => ({
  date: "2026-12-02",
  studentId: student.id,
  studentName: student.name,
  className: student.className,
  status: "Present",
  remarks: "Demo attendance",
}));

export const demoCalendarEvents: CalendarEvent[] = [
  {
    id: "DEMO-EVENT-1",
    title: "Demo Parent-Teacher Meeting",
    start_date: "2026-12-12",
    end_date: "2026-12-12",
    time: "10:30",
    category: "PTM",
    description: "Local demonstration event",
    location: "School Hall",
  },
];
