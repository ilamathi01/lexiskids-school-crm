import { useEffect, useState } from "react";
import { PageHeader } from "@/components/shell/ui";
import { Messages, type Recipient } from "@/components/admissions/Admissions";
import { apiFetch } from "@/lib/session";
import { hasLocalDemoSession } from "@/lib/local-demo";
import { loadStudents } from "@/lib/student-store";
import { loadDemoEnquiries } from "@/lib/enquiry-store";

type StudentRow = {
  id: number | string;
  studentName?: string;
  className?: string;
  status?: string;
  parentName?: string;
  whatsappNumber?: string;
  phone?: string;
};
type EnquiryRow = {
  id: number | string;
  child?: string;
  parent?: string;
  whatsapp?: string;
  phone?: string;
};

export function CommunicationModule({ demo: demoProp }: { demo?: boolean } = {}) {
  const isDemo = Boolean(demoProp) || hasLocalDemoSession();
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (isDemo) {
      const students = loadStudents().filter((s) => s.status === "Active");
      const enquiries = loadDemoEnquiries();
      setRecipients([
        ...students.map((s) => ({
          id: s.id,
          parent: s.parent,
          child: `${s.name} (${s.className})`,
          whatsapp: s.whatsapp || s.phone,
        })),
        ...enquiries.map((e) => ({
          id: `enquiry-${e.id}`,
          parent: e.parent,
          child: `${e.child} (enquiry)`,
          whatsapp: e.whatsapp || e.phone,
        })),
      ]);
      setLoading(false);
      return;
    }
    Promise.all([apiFetch("/api/students"), apiFetch("/api/enquiries")])
      .then(async ([studentsResponse, enquiriesResponse]) => {
        if (!studentsResponse.ok || !enquiriesResponse.ok) {
          throw new Error("Unable to load live parent contacts. Check your access and retry.");
        }
        const [students, enquiries] = await Promise.all([
          studentsResponse.json() as Promise<StudentRow[]>,
          enquiriesResponse.json() as Promise<EnquiryRow[]>,
        ]);
        if (!Array.isArray(students) || !Array.isArray(enquiries))
          throw new Error("Invalid contact data from server");
        const rows: Recipient[] = [
          ...students
            .filter((s) => s.status === "Active")
            .map((s) => ({
              id: String(s.id),
              parent: s.parentName ?? "Parent",
              child: `${s.studentName ?? "Student"} (${s.className ?? "Class not assigned"})`,
              whatsapp: s.whatsappNumber ?? s.phone ?? "",
            })),
          ...enquiries.map((e) => ({
            id: `enquiry-${e.id}`,
            parent: e.parent ?? "Parent",
            child: `${e.child ?? "Enquiry"} (enquiry)`,
            whatsapp: e.whatsapp ?? e.phone ?? "",
          })),
        ];
        if (active) setRecipients(rows);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Unable to load contacts");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PageHeader title="Messages" />
      <div className="page-content space-y-3 pt-3">
        <p className="px-1 text-[11px] text-muted-foreground">
          Pick a template and a live parent contact, then copy the message to send it manually.
        </p>
        {loading && (
          <p role="status" className="text-sm text-muted-foreground">
            Loading contacts…
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {!loading && !error && recipients.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No active student or enquiry contacts found.
          </p>
        )}
        {!loading && !error && <Messages list={recipients} />}
      </div>
    </>
  );
}
