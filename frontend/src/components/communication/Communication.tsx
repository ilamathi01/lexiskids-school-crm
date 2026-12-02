import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/shell/ui";
import { Messages, type Recipient } from "@/components/communication/Messages";
import { loadEnquiries } from "@/lib/enquiry-store";
import { loadStudents } from "@/lib/student-store";

export function CommunicationModule() {
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    const [studentsResult, enquiriesResult] = await Promise.allSettled([
      loadStudents(),
      loadEnquiries(),
    ]);

    const nextRecipients: Recipient[] = [];
    if (studentsResult.status === "fulfilled") {
      nextRecipients.push(
        ...studentsResult.value
          .filter((student) => student.status === "Active")
          .map((student) => ({
            id: `student-${student.id}`,
            parent: student.parent,
            child: `${student.name} (${student.className})`,
            whatsapp: student.whatsapp,
            phone: student.phone,
          })),
      );
    }
    if (enquiriesResult.status === "fulfilled") {
      nextRecipients.push(
        ...enquiriesResult.value.map((enquiry) => ({
          id: `enquiry-${enquiry.id}`,
          parent: enquiry.parent,
          child: `${enquiry.child} (enquiry)`,
          whatsapp: enquiry.whatsapp,
          phone: enquiry.phone,
        })),
      );
    }

    const failures = [studentsResult, enquiriesResult]
      .filter((result) => result.status === "rejected")
      .map((result) =>
        result.status === "rejected"
          ? result.reason instanceof Error
            ? result.reason.message
            : "Request failed."
          : "",
      );
    setRecipients(nextRecipients);
    if (failures.length) {
      setError(
        failures.length === 2
          ? `Could not load students or enquiries: ${failures.join(" ")}`
          : `Some recipients could not be loaded: ${failures[0]}`,
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <>
      <PageHeader title="Messages" />

      <div className="page-content space-y-3 pt-3">
        <p className="px-1 text-[11px] text-muted-foreground">
          Pick a template and a parent, then copy the message to send it manually.
        </p>
        {loading && (
          <p role="status" className="text-[13px] text-muted-foreground">
            Loading recipients…
          </p>
        )}
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-[12px] bg-pending-soft p-3 text-[12px] text-pending"
          >
            <span>{error}</span>
            <button
              type="button"
              className="shrink-0 font-bold underline"
              onClick={() => void refresh()}
            >
              Retry
            </button>
          </div>
        )}
        <Messages list={recipients} />
      </div>
    </>
  );
}
