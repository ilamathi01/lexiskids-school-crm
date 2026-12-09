// Expense bill attachments stored in the private "expense-bills" storage bucket.
// Files live under <userId>/<expenseId>/<fileName> so storage policies scope them to the owner.
import { supabase } from "@/integrations/supabase/client";

export const EXPENSE_BILLS_BUCKET = "expense-bills";

const SAFE_NAME = /[^a-zA-Z0-9._-]/g;

function safeFileName(name: string): string {
  const cleaned = name.replace(SAFE_NAME, "_");
  return cleaned.length ? cleaned : "bill";
}

/** Upload a bill file for an expense. Returns the storage path to save on the expense record. */
export async function uploadExpenseBill(expenseId: string, file: File): Promise<string> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error("You must be signed in to attach a bill.");
  const path = `${userData.user.id}/${expenseId}/${Date.now()}-${safeFileName(file.name)}`;
  const { error } = await supabase.storage.from(EXPENSE_BILLS_BUCKET).upload(path, file, {
    cacheControl: "3600",
    ...(file.type ? { contentType: file.type } : {}),
    upsert: false,
  });
  if (error) throw new Error(error.message || "Upload failed.");
  return path;
}

/** Create a short-lived signed URL so the owner can preview or download a bill. */
export async function getExpenseBillUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(EXPENSE_BILLS_BUCKET)
    .createSignedUrl(path, 300);
  if (error || !data?.signedUrl)
    throw new Error(error?.message || "Could not open the attached file.");
  return data.signedUrl;
}

export function billKind(fileName: string): "image" | "pdf" | "other" {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) return "image";
  if (ext === "pdf") return "pdf";
  return "other";
}
