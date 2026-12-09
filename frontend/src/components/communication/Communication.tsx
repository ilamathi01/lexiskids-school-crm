import { PageHeader } from "@/components/shell/ui";
import { Messages, type Recipient } from "@/components/admissions/Admissions";
import { initialStudents } from "@/data/students";
import { initialEnquiries } from "@/data/enquiries";

const recipients: Recipient[] = [
  ...initialStudents
    .filter((s) => s.status === "Active")
    .map((s) => ({
      id: s.id,
      parent: s.parent,
      child: `${s.name} (${s.className})`,
      whatsapp: s.whatsapp,
    })),
  ...initialEnquiries.map((e) => ({
    id: e.id,
    parent: e.parent,
    child: `${e.child} (enquiry)`,
    whatsapp: e.whatsapp,
  })),
];

export function CommunicationModule() {
  return (
    <>
      <PageHeader title="Messages" />
      <div className="page-content space-y-3 pt-3">
        <p className="px-1 text-[11px] text-muted-foreground">
          Pick a template and a parent, then copy the message to send it manually.
        </p>
        <Messages list={recipients} />
      </div>
    </>
  );
}
