import { apiRequest } from "@/api";
import { hasLocalDemoSession } from "@/lib/local-demo";
import { initialEnquiries, stages, type Enquiry, type Stage } from "@/data/enquiries";

const STORAGE_KEY = "playschool-enquiries";

function demoMode() {
  return typeof window !== "undefined" && hasLocalDemoSession();
}

function token() {
  return typeof window === "undefined"
    ? undefined
    : (window.sessionStorage.getItem("schoolCrmToken") ?? undefined);
}

function readDemo(): Enquiry[] {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initialEnquiries));
      return initialEnquiries;
    }
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value) ? (value as Enquiry[]) : initialEnquiries;
  } catch {
    return initialEnquiries;
  }
}

function writeDemo(rows: Enquiry[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
}

function normalizeStage(value: string): Stage {
  const match = stages.find((stage) => stage.toLowerCase() === value.trim().toLowerCase());
  if (!match) throw new Error("Select a valid enquiry stage.");
  return match;
}

function validate(input: Omit<Enquiry, "id"> | Enquiry) {
  if (!input.parent.trim() || !input.child.trim() || !input.phone.trim()) {
    throw new Error("Parent name, child name, and phone are required.");
  }
  if (!input.interestedClass.trim()) throw new Error("Select an interested class.");
  normalizeStage(input.stage);
}

export async function loadEnquiries(): Promise<Enquiry[]> {
  if (demoMode()) return readDemo();
  const rows = await apiRequest<Array<Record<string, unknown>>>("/enquiries", { token: token() });
  return rows.map((row) => ({
    id: String(row.id),
    parent: String(row.parent ?? row.parentName ?? ""),
    child: String(row.child ?? row.childName ?? ""),
    dob: String(row.dob ?? row.dateOfBirth ?? ""),
    phone: String(row.phone ?? ""),
    whatsapp: String(row.whatsapp ?? row.whatsappNumber ?? ""),
    area: String(row.area ?? ""),
    interestedClass: String(row.interestedClass ?? ""),
    enquiryDate: String(row.enquiryDate ?? ""),
    expectedJoining: String(row.expectedJoining ?? row.expectedJoiningDate ?? ""),
    source: String(row.source ?? "Other"),
    notes: String(row.notes ?? ""),
    nextFollowUp: String(row.nextFollowUp ?? row.nextFollowUpDate ?? ""),
    followUpDone: Boolean(row.followUpDone),
    stage: normalizeStage(String(row.stage ?? "New Enquiry")),
  }));
}

function payload(enquiry: Omit<Enquiry, "id"> | Enquiry) {
  validate(enquiry);
  return {
    parent: enquiry.parent.trim(),
    child: enquiry.child.trim(),
    dob: enquiry.dob || null,
    phone: enquiry.phone.trim(),
    whatsapp: enquiry.whatsapp.trim() || enquiry.phone.trim(),
    area: enquiry.area.trim(),
    interestedClass: enquiry.interestedClass.trim(),
    enquiryDate: enquiry.enquiryDate || null,
    expectedJoining: enquiry.expectedJoining || null,
    source: enquiry.source.trim() || "Other",
    notes: enquiry.notes.trim(),
    nextFollowUp: enquiry.nextFollowUp || null,
    followUpDone: Boolean(enquiry.followUpDone),
    stage: normalizeStage(enquiry.stage),
  };
}

export async function createEnquiry(enquiry: Omit<Enquiry, "id">): Promise<Enquiry> {
  validate(enquiry);
  if (demoMode()) {
    const created = { ...enquiry, id: `E${crypto.randomUUID()}` };
    writeDemo([created, ...readDemo()]);
    return created;
  }
  const row = await apiRequest<Record<string, unknown>>("/enquiries", {
    method: "POST",
    token: token(),
    body: JSON.stringify(payload(enquiry)),
  });
  return { ...enquiry, id: String(row.id) };
}

export async function updateEnquiry(enquiry: Enquiry): Promise<Enquiry> {
  validate(enquiry);
  if (demoMode()) {
    const rows = readDemo();
    if (!rows.some((row) => row.id === enquiry.id)) throw new Error("Enquiry not found.");
    writeDemo(rows.map((row) => (row.id === enquiry.id ? enquiry : row)));
    return enquiry;
  }
  await apiRequest(`/enquiries/${encodeURIComponent(enquiry.id)}`, {
    method: "PUT",
    token: token(),
    body: JSON.stringify(payload(enquiry)),
  });
  return enquiry;
}

export async function deleteEnquiry(id: string): Promise<void> {
  if (demoMode()) {
    writeDemo(readDemo().filter((row) => row.id !== id));
    return;
  }
  await apiRequest<void>(`/enquiries/${encodeURIComponent(id)}`, {
    method: "DELETE",
    token: token(),
  });
}
