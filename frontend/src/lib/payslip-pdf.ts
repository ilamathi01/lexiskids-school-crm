import type { PayslipSnapshot } from "./staff-store";

const rs = (v: number) => "₹" + Math.round(v).toLocaleString("en-IN");
const monthLabel = (m: string) =>
  new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

async function logoData(): Promise<string | null> {
  try {
    const response = await fetch("/lexis-kids-logo.png");
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((res) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.onerror = () => res(null);
      r.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function b64(url: string) {
  const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000)
    bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}

export async function buildPayslipPdf(p: PayslipSnapshot, revision = 1) {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const [reg, bold] = await Promise.all([
    b64("/fonts/NotoSans-Regular.ttf"),
    b64("/fonts/NotoSans-Bold.ttf"),
  ]);
  doc.addFileToVFS("NotoSans-Regular.ttf", reg);
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "normal");
  doc.addFileToVFS("NotoSans-Bold.ttf", bold);
  doc.addFont("NotoSans-Bold.ttf", "NotoSans", "bold");
  const logo = await logoData();
  if (logo) doc.addImage(logo, "PNG", 14, 10, 28, 22);
  doc.setFont("NotoSans", "bold").setFontSize(18).text("Lexis Kids Playschool", 46, 19);
  doc.setFont("NotoSans", "normal").setFontSize(10).text("education... reimagined!!", 46, 25);
  doc
    .setFont("NotoSans", "bold")
    .setFontSize(14)
    .text(
      `PAYSLIP - ${monthLabel(p.month)}${revision > 1 ? ` (Updated v${revision})` : ""}`,
      105,
      42,
      { align: "center" },
    );
  autoTable(doc, {
    startY: 48,
    theme: "plain",
    styles: { fontSize: 10, font: "NotoSans" },
    body: [
      ["Employee name", p.staff.name, "Employee ID", p.staff.employeeId || p.staff.id],
      ["Designation", p.staff.role, "Department", p.staff.department || "-"],
      ["Date of joining", p.staff.joined || "-", "Salary month", monthLabel(p.month)],
      ["Payment date", p.paymentDate || "-", "Payment mode", p.paymentMode || "-"],
    ],
    columnStyles: { 0: { fontStyle: "bold" }, 2: { fontStyle: "bold" } },
  });
  const sp = p.salary;
  const earn = [
    ["Basic salary", rs(sp.basic)],
    ["Allowances", rs(sp.allowances)],
    ["Bonus / Incentives", rs(sp.bonus)],
  ];
  const ded = [
    ["Attendance (LOP)", rs(sp.attendanceDeduction)],
    ["Leave deduction", rs(sp.leaveDeduction)],
    ["Other deductions", rs(sp.otherDeduction)],
    ["Advance salary", rs(sp.advance)],
  ];
  const rows = Array.from({ length: 4 }, (_, i) => [
    ...(earn[i] ?? ["", ""]),
    ...(ded[i] ?? ["", ""]),
  ]);
  rows.push(["Gross salary", rs(p.gross), "Total deductions", rs(p.totalDeductions)]);
  const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  autoTable(doc, {
    startY: y,
    head: [["Earnings", "Amount", "Deductions", "Amount"]],
    body: rows,
    styles: { fontSize: 10, font: "NotoSans" },
    headStyles: { fillColor: [109, 40, 217] },
    columnStyles: { 1: { halign: "right" }, 3: { halign: "right" } },
    didParseCell: (d) => {
      if (d.section === "body" && d.row.index === rows.length - 1) d.cell.styles.fontStyle = "bold";
    },
  });
  const y2 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  doc
    .setFont("NotoSans", "bold")
    .setFontSize(13)
    .text(`Net salary: ${rs(p.net)}`, 14, y2);
  doc
    .setFont("NotoSans", "normal")
    .setFontSize(10)
    .line(140, y2 + 30, 196, y2 + 30);
  doc.text("Authorized signature", 168, y2 + 36, { align: "center" });
  doc.setFontSize(8).text("This is a computer-generated payslip.", 105, 287, { align: "center" });
  return doc;
}

export async function downloadPayslip(p: PayslipSnapshot, revision = 1) {
  (await buildPayslipPdf(p, revision)).save(
    `payslip-${p.staff.id}-${p.month}${revision > 1 ? `-r${revision}` : ""}.pdf`,
  );
}
export async function viewPayslip(p: PayslipSnapshot, revision = 1) {
  const doc = await buildPayslipPdf(p, revision);
  if (!window.open(doc.output("bloburl"), "_blank"))
    throw new Error("Allow pop-ups to view the payslip.");
}
export async function printPayslip(p: PayslipSnapshot, revision = 1) {
  const doc = await buildPayslipPdf(p, revision);
  doc.autoPrint();
  const w = window.open(doc.output("bloburl"), "_blank");
  if (!w) throw new Error("Allow pop-ups to print the payslip.");
}
