import logoAsset from "@/assets/logo-asset";
import type { PayslipSnapshot } from "./staff-store";

const rs = (v: number) => "₹" + Math.round(v).toLocaleString("en-IN");

const monthLabel = (m: string) =>
  new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

// Convert the school logo into a valid PNG image.
async function logoData(): Promise<string | null> {
  try {
    const response = await fetch(logoAsset.url);

    if (!response.ok) {
      throw new Error("Unable to load school logo");
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);

    try {
      const img = new Image();

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();

        img.onerror = () => reject(new Error("Invalid logo image"));

        img.src = url;
      });

      const canvas = document.createElement("canvas");

      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;

      const ctx = canvas.getContext("2d");

      if (!ctx) {
        throw new Error("Canvas unavailable");
      }

      ctx.drawImage(img, 0, 0);

      const png = canvas.toDataURL("image/png");

      console.log("Payslip logo converted to PNG");

      return png;
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch (error) {
    console.warn("Payslip logo loading failed:", error);
    return null;
  }
}

// Load font files.
async function b64(url: string): Promise<string> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Unable to load font: ${url}`);
  }

  const buf = new Uint8Array(await response.arrayBuffer());

  let bin = "";

  for (let i = 0; i < buf.length; i += 0x8000) {
    bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  }

  return btoa(bin);
}

// Generate payslip PDF.
export async function buildPayslipPdf(p: PayslipSnapshot, revision = 1) {
  const { jsPDF } = await import("jspdf");

  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({
    unit: "mm",
    format: "a4",
  });

  // Load existing NotoSans fonts.
  const [reg, bold] = await Promise.all([
    b64("/fonts/NotoSans-Regular.ttf"),
    b64("/fonts/NotoSans-Bold.ttf"),
  ]);

  doc.addFileToVFS("NotoSans-Regular.ttf", reg);

  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "normal");

  doc.addFileToVFS("NotoSans-Bold.ttf", bold);

  doc.addFont("NotoSans-Bold.ttf", "NotoSans", "bold");

  // School logo.
  const logo = await logoData();

  if (logo) {
    try {
      doc.addImage(logo, "PNG", 14, 10, 28, 22);
    } catch (error) {
      console.warn("Unable to add logo to PDF:", error);
    }
  }

  // School header.
  doc.setFont("NotoSans", "bold").setFontSize(18).text("Lexis Kids Playschool", 46, 19);

  doc.setFont("NotoSans", "normal").setFontSize(10).text("education... reimagined!!", 46, 25);

  // Payslip title.
  doc
    .setFont("NotoSans", "bold")
    .setFontSize(14)
    .text(
      `PAYSLIP - ${monthLabel(p.month)}${revision > 1 ? ` (Updated v${revision})` : ""}`,
      105,
      42,
      { align: "center" },
    );

  // Employee details.
  autoTable(doc, {
    startY: 48,
    theme: "plain",

    styles: {
      fontSize: 10,
      font: "NotoSans",
    },

    body: [
      ["Employee name", p.staff.name, "Employee ID", p.staff.employeeId || p.staff.id],
      ["Designation", p.staff.role, "Department", p.staff.department || "-"],
      ["Date of joining", p.staff.joined || "-", "Salary month", monthLabel(p.month)],
      ["Payment date", p.paymentDate || "-", "Payment mode", p.paymentMode || "-"],
    ],

    columnStyles: {
      0: { fontStyle: "bold" },
      2: { fontStyle: "bold" },
    },
  });

  // Salary details.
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

  const y =
    (
      doc as unknown as {
        lastAutoTable: { finalY: number };
      }
    ).lastAutoTable.finalY + 6;

  // Earnings and deductions table.
  autoTable(doc, {
    startY: y,

    head: [["Earnings", "Amount", "Deductions", "Amount"]],

    body: rows,

    styles: {
      fontSize: 10,
      font: "NotoSans",
    },

    headStyles: {
      fillColor: [109, 40, 217],
    },

    columnStyles: {
      1: { halign: "right" },
      3: { halign: "right" },
    },

    didParseCell: (d) => {
      if (d.section === "body" && d.row.index === rows.length - 1) {
        d.cell.styles.fontStyle = "bold";
      }
    },
  });

  const y2 =
    (
      doc as unknown as {
        lastAutoTable: { finalY: number };
      }
    ).lastAutoTable.finalY + 10;

  // Net salary.
  doc
    .setFont("NotoSans", "bold")
    .setFontSize(13)
    .text(`Net salary: ${rs(p.net)}`, 14, y2);

  // Authorized signature.
  doc
    .setFont("NotoSans", "normal")
    .setFontSize(10)
    .line(140, y2 + 30, 196, y2 + 30);

  doc.text("Authorized signature", 168, y2 + 36, { align: "center" });

  // Footer.
  doc.setFontSize(8).text("This is a computer-generated payslip.", 105, 287, { align: "center" });

  console.log("Payslip PDF generated successfully");

  return doc;
}

// Download payslip as PDF.
export async function downloadPayslip(p: PayslipSnapshot, revision = 1) {
  try {
    console.log("PDF download started");

    const doc = await buildPayslipPdf(p, revision);

    const filename =
      `payslip-${p.staff.id}-${p.month}` + `${revision > 1 ? `-r${revision}` : ""}.pdf`;

    doc.save(filename);

    console.log("PDF download triggered");
  } catch (error) {
    console.error("PAYSLIP DOWNLOAD ERROR:", error);

    throw error;
  }
}

// View payslip in a new browser tab.
export async function viewPayslip(p: PayslipSnapshot, revision = 1) {
  const win = window.open("", "_blank");

  if (!win) {
    throw new Error("Allow pop-ups to view the payslip.");
  }

  try {
    console.log("View payslip started");

    const doc = await buildPayslipPdf(p, revision);

    win.location.href = doc.output("bloburl").toString();

    console.log("Payslip opened successfully");
  } catch (error) {
    win.close();

    console.error("PAYSLIP VIEW ERROR:", error);

    throw error;
  }
}

// Print payslip.
export async function printPayslip(p: PayslipSnapshot, revision = 1) {
  const win = window.open("", "_blank");

  if (!win) {
    throw new Error("Allow pop-ups to print the payslip.");
  }

  try {
    console.log("Print payslip started");

    const doc = await buildPayslipPdf(p, revision);

    doc.autoPrint();

    win.location.href = doc.output("bloburl").toString();

    console.log("Payslip print triggered");
  } catch (error) {
    win.close();

    console.error("PAYSLIP PRINT ERROR:", error);

    throw error;
  }
}
