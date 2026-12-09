// Mock data layer — replace with database queries later.
export const stages = [
  "New Enquiry",
  "Contacted",
  "Visit",
  "Trial",
  "Follow-up",
  "Admission",
  "Lost",
] as const;
export type Stage = (typeof stages)[number];
export const sources = [
  "Instagram",
  "Facebook",
  "Google",
  "WhatsApp",
  "Referral",
  "Walk-in",
  "Website",
  "Events",
  "Other",
] as const;

export type Enquiry = {
  id: string;
  parent: string;
  child: string;
  dob: string;
  phone: string;
  whatsapp: string;
  area: string;
  interestedClass: string;
  enquiryDate: string;
  expectedJoining: string;
  source: string;
  notes: string;
  nextFollowUp: string;
  followUpDone: boolean;
  stage: Stage;
  admission?: { date: string; className: string; joiningDate: string; notes: string } | undefined;
};

export const isoOffset = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};
export const todayIso = () => isoOffset(0);
export const fmtDate = (iso: string) =>
  iso
    ? new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
    : "—";

const rows: [string, string, string, string, Stage, number, string, boolean?][] = [];

export const initialEnquiries: Enquiry[] = [];

export type FollowUpStatus = "Due" | "Completed" | "Overdue";
export const followUpStatus = (e: Enquiry): FollowUpStatus =>
  e.followUpDone ? "Completed" : e.nextFollowUp < todayIso() ? "Overdue" : "Due";

/** Dashboard summary: follow-ups due today (incl. overdue) and the next one. */
export function followUpsDueSummary(list: Enquiry[] = initialEnquiries) {
  const due = list
    .filter((e) => !e.followUpDone && e.nextFollowUp <= todayIso())
    .sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp));
  return { count: due.length, next: due[0] };
}

export const templates = [
  "New enquiry message",
  "Visit confirmation",
  "Trial message",
  "Admission welcome",
  "Fee reminder",
  "Birthday",
  "Absence",
  "Holiday",
  "Event",
  "PTM",
  "General announcement",
] as const;

export function buildMessage(
  t: string,
  v: { parent: string; child: string; date: string; extra: string },
) {
  const p = v.parent || "Parent",
    c = v.child || "your child",
    d = v.date ? fmtDate(v.date) : "[date]",
    x = v.extra;
  const sign = "\n\n– lexiskidsplayschool";
  const m: Record<string, string> = {
    "New enquiry message": `Dear ${p}, thank you for your interest in lexiskidsplayschool for ${c}. We'd love to show you our campus. Reply to schedule a visit.`,
    "Visit confirmation": `Dear ${p}, your campus visit for ${c} is confirmed on ${d}${x ? ` at ${x}` : ""}. See you soon!`,
    "Trial message": `Dear ${p}, ${c}'s trial class is scheduled on ${d}${x ? ` at ${x}` : ""}. Please bring a water bottle and a snack.`,
    "Admission welcome": `Dear ${p}, welcome to the lexiskidsplayschool family! ${c}'s admission is confirmed. Classes begin on ${d}.`,
    "Fee reminder": `Dear ${p}, this is a gentle reminder that ${c}'s fee${x ? ` of ₹${x}` : ""} is due on ${d}. Kindly ignore if already paid.`,
    Birthday: `Happy Birthday, ${c}! 🎂 Wishing you a wonderful year full of fun and learning from all of us at lexiskidsplayschool.`,
    Absence: `Dear ${p}, ${c} was absent today (${d}). Please let us know if everything is okay.`,
    Holiday: `Dear Parents, the school will remain closed on ${d}${x ? ` for ${x}` : ""}. Classes resume on the next working day.`,
    Event: `Dear Parents, you are invited to ${x || "our event"} on ${d}. We look forward to seeing you!`,
    PTM: `Dear ${p}, the Parent-Teacher Meeting for ${c} is on ${d}${x ? ` at ${x}` : ""}. Your presence is appreciated.`,
    "General announcement": `Dear Parents, ${x || "[announcement]"}`,
  };
  return (m[t] ?? "") + sign;
}
