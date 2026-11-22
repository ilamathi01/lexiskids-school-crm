
import { PageHeader } from "@/components/shell/ui";
import {
  Messages,
  type Recipient,
} from "@/components/communication/Messages";
import { initialStudents } from "@/data/students";
import { initialEnquiries } from "@/data/enquiries";

const recipients: Recipient[] = [
  ...initialStudents
    .filter((student) => student.status === "Active")
    .map((student) => ({
      id: student.id,
      parent: student.parent,
      child: `${student.name} (${student.className})`,
      whatsapp: student.whatsapp,
      phone: student.phone,
    })),

  ...initialEnquiries.map((enquiry) => ({
    id: enquiry.id,
    parent: enquiry.parent,
    child: `${enquiry.child} (enquiry)`,
    whatsapp: enquiry.whatsapp,
    phone: enquiry.phone,
  })),
];

export function CommunicationModule() {
  return (
    <>
      <PageHeader title="Messages" />

      <div className="page-content space-y-3 pt-3">
        <p className="px-1 text-[11px] text-muted-foreground">
          Pick a template and a parent, then copy the message to send it
          manually.
        </p>

        <Messages list={recipients} />
      </div>
    </>
  );
}
