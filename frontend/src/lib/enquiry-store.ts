import type { Enquiry } from "@/data/enquiries";
import { apiFetch } from "@/lib/session";

type BackendEnquiry = Omit<Enquiry, "id"> & { id: number | string };

function fromBackend(row: BackendEnquiry): Enquiry {
  return {
    ...row,
    id: String(row.id),
    parent: row.parent ?? "",
    child: row.child ?? "",
    dob: row.dob ?? "",
    phone: row.phone ?? "",
    whatsapp: row.whatsapp ?? row.phone ?? "",
    area: row.area ?? "",
    interestedClass: row.interestedClass ?? "",
    enquiryDate: row.enquiryDate ?? "",
    expectedJoining: row.expectedJoining ?? "",
    source: row.source ?? "",
    notes: row.notes ?? "",
    nextFollowUp: row.nextFollowUp ?? "",
    followUpDone: Boolean(row.followUpDone),
    stage: row.stage,
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await apiFetch(path, init);
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      body && typeof body === "object" && "message" in body
        ? String(body.message)
        : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return body as T;
}

export async function loadEnquiries(): Promise<Enquiry[]> {
  const rows = await request<BackendEnquiry[]>("/api/enquiries");
  return rows.map(fromBackend);
}

function toBackend(enquiry: Enquiry) {
  return {
    area: enquiry.area,
    child: enquiry.child,
    dob: enquiry.dob || null,
    enquiryDate: enquiry.enquiryDate || null,
    expectedJoining: enquiry.expectedJoining || null,
    interestedClass: enquiry.interestedClass,
    nextFollowUp: enquiry.nextFollowUp || null,
    notes: enquiry.notes,
    parent: enquiry.parent,
    phone: enquiry.phone,
    source: enquiry.source,
    stage: enquiry.stage,
    whatsapp: enquiry.whatsapp,
    followUpDone: enquiry.followUpDone,
  };
}

export async function saveEnquiry(enquiry: Enquiry): Promise<Enquiry> {
  const isExisting = /^\d+$/.test(enquiry.id);
  const row = await request<BackendEnquiry>(
    isExisting ? `/api/enquiries/${encodeURIComponent(enquiry.id)}` : "/api/enquiries",
    { method: isExisting ? "PUT" : "POST", body: JSON.stringify(toBackend(enquiry)) },
  );
  return fromBackend(row);
}

export async function deleteEnquiry(id: string): Promise<void> {
  const response = await apiFetch(`/api/enquiries/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!response.ok) throw new Error(`Unable to delete enquiry (${response.status})`);
}

const DEMO_ENQUIRIES_KEY = "lexis-demo-enquiries-v1";

export function loadDemoEnquiries(): Enquiry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DEMO_ENQUIRIES_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Enquiry[]) : [];
  } catch {
    return [];
  }
}

export function saveDemoEnquiry(enquiry: Enquiry): Enquiry {
  const current = loadDemoEnquiries();
  const next = current.some((item) => item.id === enquiry.id)
    ? current.map((item) => (item.id === enquiry.id ? enquiry : item))
    : [enquiry, ...current];
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DEMO_ENQUIRIES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return enquiry;
}

export function deleteDemoEnquiry(id: string): void {
  const next = loadDemoEnquiries().filter((item) => item.id !== id);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DEMO_ENQUIRIES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
}
