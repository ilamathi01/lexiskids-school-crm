// Temporary browser-local storage for admission enquiries.
// Replace with backend API integration when backend is ready.

import { initialEnquiries, type Enquiry } from "@/data/enquiries";

const KEY = "lexis-enquiries-v1";

// Fetch enquiries
export async function loadEnquiries(): Promise<Enquiry[]> {
  if (typeof window === "undefined") {
    return initialEnquiries;
  }

  try {
    const raw = localStorage.getItem(KEY);

    if (!raw) return initialEnquiries;

    const parsed = JSON.parse(raw);

    return Array.isArray(parsed) ? (parsed as Enquiry[]) : initialEnquiries;
  } catch (error) {
    console.error("Load enquiries error:", error);
    throw error;
  }
}

// Add or update enquiry
export async function saveEnquiry(enquiry: Enquiry): Promise<void> {
  try {
    const list = await loadEnquiries();

    const exists = list.some((item) => item.id === enquiry.id);

    const updated = exists
      ? list.map((item) => (item.id === enquiry.id ? enquiry : item))
      : [enquiry, ...list];

    localStorage.setItem(KEY, JSON.stringify(updated));
  } catch (error) {
    console.error("Save enquiry error:", error);
    throw error;
  }
}

// Delete enquiry
export async function deleteEnquiry(id: string): Promise<void> {
  try {
    const list = await loadEnquiries();

    const updated = list.filter((item) => item.id !== id);

    localStorage.setItem(KEY, JSON.stringify(updated));
  } catch (error) {
    console.error("Delete enquiry error:", error);
    throw error;
  }
}
