import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { archiveStudent, deleteStudent, loadStudents, saveStudent } from "@/lib/student-store";
import { Search, Phone, MessageCircle, FileText, Pencil } from "lucide-react";
import { classes, type ClassName, type Student } from "@/data/students";
import {
  Avatar,
  Card,
  Chip,
  ConfirmDialog,
  PageHeader,
  PrimaryButton,
  StatusPill,
} from "@/components/shell/ui";
import { StudentForm } from "./StudentForm";
import { StudentDocuments } from "./StudentDocuments";
import { toast } from "sonner";
import { getCurrentRole } from "@/lib/role-permissions";

export function StudentsModule() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    loadStudents()
      .then((next) => {
        if (active) {
          setStudents(next);
        }
      })
      .catch(() => {
        if (active) {
          setError("Could not load students from the server. Refresh to retry.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const [selected, setSelected] = useState<Student | null>(null);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");
  const [cls, setCls] = useState<ClassName | "All">("All");
  const [status, setStatus] = useState<"All" | "Active" | "Left">("All");

  const list = useMemo(
    () =>
      students.filter(
        (s) =>
          (cls === "All" || s.className === cls) &&
          (status === "All" || s.status === status) &&
          (s.name + s.parent + s.phone).toLowerCase().includes(q.toLowerCase()),
      ),
    [students, q, cls, status],
  );

  const persist = async (student: Student) => {
    const isNew = !students.some((s) => s.id === student.id);
    const saved = await saveStudent(student, isNew);
    setStudents((current) =>
      isNew ? [saved, ...current] : current.map((s) => (s.id === saved.id ? saved : s)),
    );
    setSelected(saved);
    setAdding(false);
    toast.success("Student saved successfully");
  };
  if (selected)
    return (
      <StudentProfile
        s={selected}
        onBack={() => setSelected(null)}
        onSave={persist}
        onArchive={async () => {
          const saved = await archiveStudent(selected.id);
          setStudents((current) =>
            current.map((student) => (student.id === saved.id ? saved : student)),
          );
          setStatus("Active");
          setSelected(null);
          toast.success("Student marked as Left. Records have been kept.");
        }}
        onDelete={async () => {
          await deleteStudent(selected.id);
          setStudents((current) => current.filter((student) => student.id !== selected.id));
          setSelected(null);
          toast.success("Student deleted successfully");
        }}
      />
    );

  return (
    <>
      <PageHeader
        title="Students"
        action={
          <PrimaryButton disabled={loading || !!error} onClick={() => setAdding(true)}>
            + Add Student
          </PrimaryButton>
        }
      />
      <div className="page-content space-y-3 pt-3">
        {loading && <p className="text-[13px] text-muted-foreground">Loading students…</p>}
        {error && (
          <p role="alert" className="text-[13px] text-expense">
            {error}
          </p>
        )}
        <label className="flex h-11 items-center gap-2 rounded-[12px] border border-border bg-card px-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, parent or phone"
            className="min-w-0 w-full bg-transparent text-[13px] outline-none"
          />
        </label>
        <div className="filter-strip flex gap-2 overflow-x-auto pb-1">
          {(["All", ...classes] as const).map((c) => (
            <Chip key={c} active={cls === c} onClick={() => setCls(c)}>
              {c}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {(["All", "Active", "Left"] as const).map((s) => (
            <Chip key={s} active={status === s} onClick={() => setStatus(s)}>
              {s}
            </Chip>
          ))}
          <span className="ml-auto self-center text-[11px] text-muted-foreground">
            {list.length} students
          </span>
        </div>
        <div className="record-grid gap-2.5">
          {list.map((s) => (
            <button key={s.id} onClick={() => setSelected(s)} className="text-left">
              <Card className="flex items-center gap-3 p-3">
                <Avatar name={s.name} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[13px] font-bold text-ink">{s.name}</p>
                    <StatusPill status={s.status} />
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {s.className} · DOB {s.dob} · Joined {s.joined}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {s.parent} · {s.phone}
                  </p>
                </div>
                <a
                  href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}`}
                  onClick={(e) => e.stopPropagation()}
                  aria-label="WhatsApp"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-income-soft text-income"
                >
                  <MessageCircle className="h-[18px] w-[18px]" />
                </a>
              </Card>
            </button>
          ))}
          {list.length === 0 && (
            <p className="py-8 text-center text-[13px] text-muted-foreground">No students found.</p>
          )}
        </div>
      </div>
      {adding && <StudentForm onClose={() => setAdding(false)} onSave={persist} />}
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="p-4">
      <h2 className="mb-2 text-[12px] font-bold uppercase tracking-wide text-muted-foreground">
        {title}
      </h2>
      {children}
    </Card>
  );
}
function Row({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 text-[13px]">
      <span className="text-muted-foreground">{k}</span>
      <span className="min-w-0 break-words text-right font-semibold text-ink">{v}</span>
    </div>
  );
}

function StudentProfile({
  s,
  onBack,
  onSave,
  onDelete,
  onArchive,
}: {
  s: Student;
  onBack: () => void;
  onSave: (s: Student) => Promise<void>;
  onDelete: () => Promise<void>;
  onArchive: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"delete" | "archive" | null>(null);
  const [deleting, setDeleting] = useState(false);
  const deletingRef = useRef(false);
  const isAdmin = getCurrentRole() === "ADMIN";
  const tel = s.phone.replace(/\D/g, "");
  return (
    <>
      <PageHeader
        title="Student profile"
        onBack={() => {
          if (!deletingRef.current) onBack();
        }}
        action={
          <PrimaryButton onClick={() => setEditing(true)} className="flex items-center gap-2">
            <Pencil className="h-4 w-4" />
            Edit
          </PrimaryButton>
        }
      />
      <div className="page-content space-y-3 pt-3">
        <Card className="flex flex-col items-center p-5 text-center">
          <Avatar name={s.name} size={72} />
          <p className="mt-2 text-lg font-bold text-ink">{s.name}</p>
          <p className="text-[12px] text-muted-foreground">
            {s.className} · ID {s.id}
          </p>
          <div className="mt-2">
            <StatusPill status={s.status} />
          </div>
          <div className="mt-4 grid w-full grid-cols-2 gap-2">
            <a
              href={`tel:+${tel}`}
              className="flex h-11 items-center justify-center gap-2 rounded-[12px] bg-primary-soft text-[13px] font-bold text-primary"
            >
              <Phone className="h-4 w-4" />
              Call
            </a>
            <a
              href={`https://wa.me/${tel}`}
              className="flex h-11 items-center justify-center gap-2 rounded-[12px] bg-income-soft text-[13px] font-bold text-income"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
          </div>
        </Card>
        {isAdmin ? (
          <div className="flex flex-wrap gap-2">
            {s.status === "Active" && (
              <PrimaryButton
                variant="ghost"
                className="flex-1 border border-border"
                onClick={() => setConfirmAction("archive")}
              >
                Mark as Left
              </PrimaryButton>
            )}
            <PrimaryButton
              variant="ghost"
              className="flex-1 border border-pending text-pending"
              onClick={() => setConfirmAction("delete")}
            >
              Delete Student
            </PrimaryButton>
          </div>
        ) : (
          <p className="text-[12px] text-muted-foreground">Only an admin can delete students.</p>
        )}
        <div className="record-grid gap-3">
          <Section title="Student details">
            <Row k="Class" v={s.className} />
            <Row k="Date of birth" v={s.dob} />
            <Row k="Joining date" v={s.joined} />
            <Row k="Status" v={s.status} />
            {s.gender && <Row k="Gender" v={s.gender} />}
            {s.admissionNumber && <Row k="Admission number" v={s.admissionNumber} />}
          </Section>
          <Section title="Parent & contact">
            <Row k="Parent" v={s.parent} />
            <Row k="Phone" v={s.phone} />
            <Row k="WhatsApp" v={s.whatsapp} />
            <Row k="Emergency" v={s.emergency} />
            {s.guardianRelationship && <Row k="Relationship" v={s.guardianRelationship} />}
            {s.email && <Row k="Email" v={s.email} />}
            {s.address && <Row k="Address" v={s.address} />}
          </Section>
          <Section title="Documents">
            {s.documents.map((d) => (
              <div
                key={d}
                className="flex items-center gap-2 py-1.5 text-[13px] text-muted-foreground"
              >
                <FileText className="h-4 w-4" />
                <span className="flex-1">{d} · Existing record</span>
              </div>
            ))}
            <StudentDocuments student={s} />
          </Section>
          {s.notes && (
            <Section title="Notes">
              <p className="break-words text-[13px] text-ink">{s.notes}</p>
            </Section>
          )}
          <Section title="Activities enrolled">
            <div className="flex flex-wrap gap-2">
              {s.activities.map((a) => (
                <span
                  key={a}
                  className="rounded-full bg-activity-soft px-3 py-1 text-[11px] font-semibold text-activity"
                >
                  {a}
                </span>
              ))}
              {s.daycare && (
                <span className="rounded-full bg-daycare-soft px-3 py-1 text-[11px] font-semibold text-daycare">
                  Daycare
                </span>
              )}
            </div>
          </Section>
        </div>
      </div>
      {editing && (
        <StudentForm
          student={s}
          onClose={() => setEditing(false)}
          onSave={async (next) => {
            await onSave(next);
            setEditing(false);
          }}
        />
      )}
      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmAction === "archive" ? "Mark student as Left?" : "Delete student?"}
        description={
          confirmAction === "archive"
            ? `Mark ${s.name} as Left? They will be removed from active lists, but their profile, parent details and all records will be kept. You can find them using the Left filter.`
            : `Delete ${s.name}? Parent details will be kept. Students with linked attendance, fees, payments or documents cannot be deleted; use Mark as Left instead.`
        }
        confirmLabel={confirmAction === "archive" ? "Mark as Left" : "Delete"}
        destructive={confirmAction === "delete"}
        busy={deleting}
        onCancel={() => {
          if (!deletingRef.current) setConfirmAction(null);
        }}
        onConfirm={async () => {
          if (deletingRef.current) return;
          deletingRef.current = true;
          setDeleting(true);
          try {
            if (confirmAction === "archive") await onArchive();
            else if (confirmAction === "delete") await onDelete();
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not update student.");
            setConfirmAction(null);
          } finally {
            deletingRef.current = false;
            setDeleting(false);
          }
        }}
      />
    </>
  );
}
