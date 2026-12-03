import { apiRequest } from "@/api";

export async function uploadExpenseBill(file: File): Promise<string> {
  if (file.size <= 0 || file.size > 10 * 1024 * 1024)
    throw new Error("File must be non-empty and 10 MB or smaller.");
  const form = new FormData();
  form.append("file", file);
  const result = await apiRequest<{ id: string }>("/expenses/attachments", {
    method: "POST",
    body: form,
  });
  return result.id;
}

export async function getExpenseBillUrl(path: string): Promise<string> {
  const result = await apiRequest<{ url: string }>(
    `/expenses/attachments/${encodeURIComponent(path)}/url`,
  );
  return result.url;
}

export function billKind(fileName: string): "image" | "pdf" | "other" {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) return "image";
  if (ext === "pdf") return "pdf";
  return "other";
}
