import { initialStudents } from "./students";

/* =====================================================
   FEE TYPES
===================================================== */

export const feeTypes = [
  "Application",
  "Term 1",
  "Term 2",
  "Term 3",
  "Annual",
] as const;

export type FeeType = (typeof feeTypes)[number];

export const terms = [
  "Term 1",
  "Term 2",
  "Term 3",
  "Annual",
] as const;

export type Term = (typeof terms)[number];


/* =====================================================
   MASTER FEE STRUCTURE

   Each program has its own fixed fee amount.
===================================================== */

export type FeeStructure = {
  id: string;
  category: string;
  program: string;
  feeType: FeeType;
  amount: number;
};

export const feeStructure: FeeStructure[] = [
  
  {
    id: "playgroup-application",
    category: "School",
    program: "Play Group",
    feeType: "Application",
    amount: 4000,
  },
  {
    id: "playgroup-term-1",
    category: "School",
    program: "Play Group",
    feeType: "Term 1",
    amount: 20000,
  },
  {
    id: "playgroup-term-2",
    category: "School",
    program: "Play Group",
    feeType: "Term 2",
    amount: 10000,
  },
  {
    id: "playgroup-term-3",
    category: "School",
    program: "Play Group",
    feeType: "Term 3",
    amount: 7000,
  },
  {
    id: "playgroup-annual",
    category: "School",
    program: "Play Group",
    feeType: "Annual",
    amount: 41000,
  },

  // =====================================================
  // PRE-KG
  // =====================================================
  {
    id: "prekg-application",
    category: "School",
    program: "Pre-KG",
    feeType: "Application",
    amount: 4000,
  },
  {
    id: "prekg-term-1",
    category: "School",
    program: "Pre-KG",
    feeType: "Term 1",
    amount: 21000,
  },
  {
    id: "prekg-term-2",
    category: "School",
    program: "Pre-KG",
    feeType: "Term 2",
    amount: 10000,
  },
  {
    id: "prekg-term-3",
    category: "School",
    program: "Pre-KG",
    feeType: "Term 3",
    amount: 10000,
  },
  {
    id: "prekg-annual",
    category: "School",
    program: "Pre-KG",
    feeType: "Annual",
    amount: 45000,
  },

  // =====================================================
  // LKG
  // =====================================================
  {
    id: "lkg-application",
    category: "School",
    program: "LKG",
    feeType: "Application",
    amount: 4000,
  },
  {
    id: "lkg-term-1",
    category: "School",
    program: "LKG",
    feeType: "Term 1",
    amount: 24000,
  },
  {
    id: "lkg-term-2",
    category: "School",
    program: "LKG",
    feeType: "Term 2",
    amount: 10000,
  },
  {
    id: "lkg-term-3",
    category: "School",
    program: "LKG",
    feeType: "Term 3",
    amount: 10000,
  },
  {
    id: "lkg-annual",
    category: "School",
    program: "LKG",
    feeType: "Annual",
    amount: 48000,
  },

  // =====================================================
  // UKG
  // =====================================================
  {
    id: "ukg-application",
    category: "School",
    program: "UKG",
    feeType: "Application",
    amount: 4000,
  },
  {
    id: "ukg-term-1",
    category: "School",
    program: "UKG",
    feeType: "Term 1",
    amount: 24000,
  },
  {
    id: "ukg-term-2",
    category: "School",
    program: "UKG",
    feeType: "Term 2",
    amount: 12000,
  },
  {
    id: "ukg-term-3",
    category: "School",
    program: "UKG",
    feeType: "Term 3",
    amount: 12000,
  },
  {
    id: "ukg-annual",
    category: "School",
    program: "UKG",
    feeType: "Annual",
    amount: 52000,
  },
];


/* =====================================================
   DUE DATES
===================================================== */

export const dueDates: Partial<Record<FeeType, string>> = {
  Application: "At admission",
  "Term 1": "10/06/2026",
  "Term 2": "10/10/2026",
  "Term 3": "10/01/2027",
};


/* =====================================================
   STUDENT FEE RECORD
===================================================== */

export type FeeRecord = {
  id: string;
  studentId: string;
  studentName: string;
  className: string;

  feeStructureId: string;
  feeType: FeeType;

  dueDate: string;
  total: number;
  paid: number;
  discount: number;
};


/* =====================================================
   PAYMENT
===================================================== */

export const paymentMethods = [
  "Cash",
  "UPI",
  "Bank Transfer",
  "Cheque",
  "Card",
] as const;

export type PaymentMethod =
  (typeof paymentMethods)[number];

export type Payment = {
  id: string;
  feeId: string;
  studentId: string;
  studentName: string;
  feeType: FeeType;
  amount: number;
  date: string;
  method: PaymentMethod;
  discount: number;
  notes: string;
};


/* =====================================================
   AUTO CALCULATIONS
===================================================== */

export const balanceOf = (
  fee: Pick<FeeRecord, "total" | "paid" | "discount">
) =>
  Math.max(0, fee.total - fee.discount - fee.paid);

export const statusOf = (
  fee: FeeRecord
): "Paid" | "Pending" | "Partial" => {
  const balance = balanceOf(fee);

  if (balance === 0) return "Paid";
  if (fee.paid > 0) return "Partial";

  return "Pending";
};


/* =====================================================
   CREATE STUDENT FEES AUTOMATICALLY

   Student className → matching fee structure
===================================================== */

const activeStudents = initialStudents.filter(
  (student) => student.status === "Active"
);

export const initialFees: FeeRecord[] =
  activeStudents.flatMap((student) => {

    const studentFees = feeStructure.filter(
      (fee) => fee.program === student.className
    );

    return studentFees.map((fee) => ({
      id: `${student.id}-${fee.id}`,

      studentId: student.id,
      studentName: student.name,
      className: student.className,

      feeStructureId: fee.id,
      feeType: fee.feeType,

      total: fee.amount,
      paid: 0,
      discount: 0,

      dueDate: dueDates[fee.feeType] ?? "",
    }));
  });


/* =====================================================
   HELPER FUNCTIONS
===================================================== */

export function getStudentFees(studentId: string) {
  return initialFees.filter(
    (fee) => fee.studentId === studentId
  );
}

export function getProgramFees(program: string) {
  return feeStructure.filter(
    (fee) => fee.program === program
  );
}

export const inr = (amount: number) =>
  "₹" + Math.round(amount).toLocaleString("en-IN");


/* =====================================================
   DAYCARE
===================================================== */

export const daycareRates = {
  hourly: 100,
  saturday: 200,
  holiday: 300,
  snacks: 50,
};

export type DayType =
  | "Weekday"
  | "Saturday"
  | "Holiday";

export type DaycareDay = {
  date: string;
  checkIn: string;
  checkOut: string;
  type: DayType;
  snacks: boolean;
};

export const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);

  return (hours ?? 0) * 60 + (minutes ?? 0);
};

export const hoursBetween = (
  checkIn: string,
  checkOut: string
) =>
  Math.max(
    0,
    (toMinutes(checkOut) - toMinutes(checkIn)) / 60
  );

export const fmtTime = (time: string) => {
  const [hours = 0, minutes = 0] =
    time.split(":").map(Number);

  const displayHour =
    ((hours + 11) % 12) + 1;

  return `${String(displayHour).padStart(
    2,
    "0"
  )}:${String(minutes).padStart(
    2,
    "0"
  )} ${hours < 12 ? "AM" : "PM"}`;
};

const daycareKids = activeStudents
  .filter((student) => student.daycare)
  .slice(0, 6);

const times = [
  ["08:30", "17:30"],
  ["09:00", "16:00"],
  ["08:15", "18:00"],
  ["10:00", "14:30"],
] as const;

export const daycareLogs = daycareKids.map(
  (student, index) => ({
    studentId: student.id,
    name: student.name,

    days: Array.from(
      { length: 22 },
      (_, day): DaycareDay => {
        const [checkIn, checkOut] =
          times[(day + index) % times.length];

        return {
          date: `${String(day + 1).padStart(
            2,
            "0"
          )} Oct`,

          checkIn,
          checkOut,

          type:
            day % 7 === 5
              ? "Saturday"
              : day === 19
              ? "Holiday"
              : "Weekday",

          snacks:
            (day + index) % 3 !== 0,
        };
      }
    ),
  })
);


/* =====================================================
   DAYCARE BILL
===================================================== */

export function daycareBill(
  days: DaycareDay[],
  rates = daycareRates
) {
  const hours = days.reduce(
    (total, day) =>
      total +
      hoursBetween(day.checkIn, day.checkOut),
    0
  );

  const saturdayDays = days.filter(
    (day) => day.type === "Saturday"
  ).length;

  const holidayDays = days.filter(
    (day) => day.type === "Holiday"
  ).length;

  const snackDays = days.filter(
    (day) => day.snacks
  ).length;

  const lines = [
    {
      label: `Care hours · ${hours.toFixed(
        1
      )} h × ₹${rates.hourly}`,
      amount: Math.round(hours * rates.hourly),
    },
    {
      label: `Saturday care · ${saturdayDays} × ₹${rates.saturday}`,
      amount: saturdayDays * rates.saturday,
    },
    {
      label: `Holiday care · ${holidayDays} × ₹${rates.holiday}`,
      amount: holidayDays * rates.holiday,
    },
    {
      label: `Snacks · ${snackDays} × ₹${rates.snacks}`,
      amount: snackDays * rates.snacks,
    },
  ];

  return {
    hours,
    lines,
    total: lines.reduce(
      (total, line) => total + line.amount,
      0
    ),
  };
}


/* =====================================================
   EXTRA-CURRICULAR
===================================================== */

export const activities = [
  "Chess",
  "Keyboard/Piano",
  "Drawing",
  "Tuition",
  "Other",
] as const;

export type ActivityPayment = {
  id: string;
  studentName: string;
  activity: string;
  month: string;
  amount: number;
};

export const months = [
  "Aug 2026",
  "Sep 2026",
  "Oct 2026",
];

export const initialActivityPayments:
  ActivityPayment[] =
  activeStudents
    .slice(0, 12)
    .flatMap((student, index) =>
      months.map(
        (month, monthIndex) => ({
          id: `${student.id}-a${monthIndex}`,
          studentName: student.name,
          activity:
            activities[
              index % activities.length
            ],
          month,
          amount:
            [2000, 1500, 1200, 2500, 1000][
              index % 5
            ],
        })
      )
    );