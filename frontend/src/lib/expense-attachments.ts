// Expense bill attachments stored by the Spring Boot private-file API.
import { apiFetch } from "@/lib/session";

export const EXPENSE_BILLS_BUCKET = "expense-bills";

const SAFE_NAME = /[^a-zA-Z0-9._-]/g;

function safeFileName(name: string): string {
  const cleaned = name.replace(SAFE_NAME, "_");
  return cleaned.length ? cleaned : "bill";
}

/** Upload a bill file for an expense. Returns the private file id to save on the expense record. */
export async function uploadExpenseBill(_expenseId: string, file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const response = await apiFetch("/api/expenses/attachments", { method: "POST", body: form });
  if (!response.ok) throw new Error(`Upload failed (${response.status}).`);
  const data = (await response.json()) as { id?: string };
  if (!data.id) throw new Error("Upload failed.");
  return data.id;
}

/** Create a short-lived signed URL so the owner can preview or download a bill. */
export async function getExpenseBillUrl(path: string): Promise<string> {
  const response = await apiFetch(`/api/expenses/attachments/${encodeURIComponent(path)}/url`);
  if (!response.ok) throw new Error(`Request failed (${response.status}).`);
  const data = (await response.json()) as { url?: string };
  if (!data.url) throw new Error("Could not open the attached file.");
  return data.url;
}

export function billKind(fileName: string): "image" | "pdf" | "other" {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) return "image";
  if (ext === "pdf") return "pdf";
  return "other";
}

export { safeFileName };

/** Delete an uploaded bill that is no longer referenced by an expense. */
export async function deleteExpenseBill(path: string): Promise<void> {
  if (!path) return;
  const response = await apiFetch(`/api/expenses/attachments/${encodeURIComponent(path)}`, {
    method: "DELETE",
  });
  if (!response.ok && response.status !== 404)
    throw new Error(`Attachment cleanup failed (${response.status}).`);
}
