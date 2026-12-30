import { useEffect, useRef, useState } from "react";
import { Eye, Upload, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import type { Student } from "@/data/students";
import { PrimaryButton, Sheet } from "@/components/shell/ui";
import { hasSessionRole } from "@/lib/session";
import {
  documentKinds,
  loadStudentDocuments,
  studentDocumentUrl,
  uploadStudentDocument,
  validateStudentFile,
  type DocumentKind,
  type StudentDocument,
} from "@/lib/student-profile";

export function StudentDocuments({ student }: { student: Student }) {
  const canEdit = hasSessionRole("ADMIN", "OFFICE");
  const [documents, setDocuments] = useState<StudentDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<DocumentKind | null>(null);
  const [replace, setReplace] = useState<{
    kind: DocumentKind;
    file: File;
    previous: StudentDocument;
  } | null>(null);
  const [preview, setPreview] = useState<{ document: StudentDocument; url: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const kind = useRef<DocumentKind>("aadhaar");
  const reload = () => {
    setLoading(true);
    setError("");
    loadStudentDocuments(student.id)
      .then(setDocuments)
      .catch(() => setError("Could not load documents. Please retry."))
      .finally(() => setLoading(false));
  };
  useEffect(reload, [student.id]);
  const upload = async (key: DocumentKind, file: File, previous?: StudentDocument) => {
    setBusy(key);
    setError("");
    try {
      const saved = await uploadStudentDocument(student, key, file, previous);
      setDocuments((current) => [...current.filter((d) => d.kind !== key), saved]);
      toast.success(previous ? "Document replaced successfully" : "Document uploaded successfully");
      setReplace(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Please retry.");
    } finally {
      setBusy(null);
    }
  };
  return (
    <>
      <input
        ref={input}
        type="file"
        className="hidden"
        accept=".pdf,.jpg,.jpeg,.png"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            validateStudentFile(file);
            const previous = documents.find((d) => d.kind === kind.current);
            if (previous) setReplace({ kind: kind.current, file, previous });
            else void upload(kind.current, file);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Invalid file.");
          }
        }}
      />
      {loading ? (
        <p className="text-[13px] text-muted-foreground">Loading documents…</p>
      ) : (
        (Object.keys(documentKinds) as DocumentKind[]).map((key) => {
          const document = documents.find((d) => d.kind === key);
          return (
            <div key={key} className="border-b border-border py-3 last:border-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] font-semibold text-ink">{documentKinds[key]}</p>
                <span
                  className={`text-[11px] font-semibold ${document ? "text-income" : "text-pending"}`}
                >
                  {document ? "Uploaded" : "Pending"}
                </span>
              </div>
              {document && (
                <>
                  <p className="mt-1 break-all text-[12px] text-muted-foreground">
                    {document.file_name}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Uploaded {new Date(document.uploaded_at).toLocaleString("en-IN")}
                  </p>
                </>
              )}
              <div className="mt-2 flex flex-wrap gap-2">
                {document && (
                  <PrimaryButton
                    variant="ghost"
                    disabled={busy !== null}
                    onClick={async () => {
                      setBusy(key);
                      try {
                        setPreview({ document, url: await studentDocumentUrl(document) });
                      } catch (err) {
                        setError(err instanceof Error ? err.message : "Could not open document.");
                      } finally {
                        setBusy(null);
                      }
                    }}
                    className="flex items-center gap-2"
                  >
                    <Eye className="h-4 w-4" />
                    View
                  </PrimaryButton>
                )}
                {canEdit && (
                  <PrimaryButton
                    variant="ghost"
                    disabled={busy !== null || loading || !!error}
                    onClick={() => {
                      kind.current = key;
                      input.current?.click();
                    }}
                    className="flex items-center gap-2"
                  >
                    {document ? <RefreshCw className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
                    {busy === key ? "Please wait…" : document ? "Replace" : "Upload"}
                  </PrimaryButton>
                )}
              </div>
            </div>
          );
        })
      )}
      {error && (
        <div role="alert">
          <p className="text-[13px] text-expense">{error}</p>
          <PrimaryButton variant="ghost" onClick={reload}>
            Retry
          </PrimaryButton>
        </div>
      )}
      {replace && (
        <Sheet
          title="Replace document?"
          onClose={() => {
            if (!busy) setReplace(null);
          }}
        >
          <p className="break-words text-[13px]">
            Replace {replace.previous.file_name} with {replace.file.name}?
          </p>
          <div className="flex gap-2">
            <PrimaryButton
              disabled={busy !== null}
              onClick={() => void upload(replace.kind, replace.file, replace.previous)}
            >
              Confirm replacement
            </PrimaryButton>
            <PrimaryButton
              variant="ghost"
              disabled={busy !== null}
              onClick={() => setReplace(null)}
            >
              Cancel
            </PrimaryButton>
          </div>
        </Sheet>
      )}
      {preview && (
        <Sheet
          title={documentKinds[preview.document.kind as DocumentKind]}
          onClose={() => setPreview(null)}
        >
          <p className="break-all text-[13px] font-semibold">{preview.document.file_name}</p>
          <p className="text-[11px] text-muted-foreground">
            Uploaded {new Date(preview.document.uploaded_at).toLocaleString("en-IN")}
          </p>
          {preview.document.content_type === "application/pdf" ? (
            <iframe
              title={preview.document.file_name}
              src={preview.url}
              className="h-[60vh] w-full border border-border"
            />
          ) : (
            <img
              src={preview.url}
              alt={preview.document.file_name}
              className="max-h-[60vh] w-full object-contain"
            />
          )}
          <a
            href={preview.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-[13px] font-semibold text-primary"
          >
            Open in new tab
          </a>
        </Sheet>
      )}
    </>
  );
}
