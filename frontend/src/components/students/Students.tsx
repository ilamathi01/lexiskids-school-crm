import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Search, Phone, MessageCircle, FileText, Pencil, Trash2 } from "lucide-react";
import { loadStudents, saveStudents } from "@/lib/student-store";
import { classes, type ClassName, type Student } from "@/data/students";
import {
  Avatar,
  Card,
  Chip,
  PageHeader,
  PrimaryButton,
  Sheet,
  StatusPill,
} from "@/components/shell/ui";
import { StudentForm } from "./StudentForm";
import { StudentDocuments } from "./StudentDocuments";
import {
  loadStudentProfiles,
  saveStudentProfile,
  deleteStudentProfile,
  archiveStudentProfile,
} from "@/lib/student-profile";
import { hasLocalDemoSession } from "@/lib/local-demo";
import { hasSessionRole } from "@/lib/session";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export function StudentsModule({ demo: demoProp }: { demo?: boolean } = {}) {
  const [students, setStudents] = useState<Student[]>([]);
  const queryClient = useQueryClient();
  const [deleting, setDeleting] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [demo, setDemo] = useState(Boolean(demoProp));
  const isAdmin = Boolean(demoProp) || hasLocalDemoSession() || hasSessionRole("ADMIN");
  const canEdit = isAdmin || hasSessionRole("OFFICE");
  useEffect(() => {
    let active = true;
    const isDemo = Boolean(demoProp) || hasLocalDemoSession();
    setDemo(isDemo);
    if (isDemo) {
      // Demo records are intentionally browser-local and never treated as cloud data.
      setStudents(loadStudents());
      setLoading(false);
      return;
    }
    loadStudentProfiles()
      .then((next) => {
        if (active) {
          setStudents(next);
        }
      })
      .catch(() => {
        if (active) {
          setStudents([]);
          setError("Could not load saved student profiles. Refresh to retry.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [demoProp]);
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
    // Demo mode keeps changes in the browser store only; Cloud saves are
    // unavailable to demo sessions by design.
    if (demo) {
      const next = students.some((s) => s.id === student.id)
        ? students.map((s) => (s.id === student.id ? student : s))
        : [student, ...students];
      saveStudents(next);
      setStudents(next);
      setSelected(student);
      setAdding(false);
      toast.info("Saved in the local demo (not the school database).");
      return;
    }
    const saved = await saveStudentProfile(student);
    const next = students.some((s) => s.id === saved.id)
      ? students.map((s) => (s.id === saved.id ? saved : s))
      : [saved, ...students];
    setStudents(next);
    setSelected(saved);
    setAdding(false);
    void queryClient.invalidateQueries({ queryKey: ["dashboard", "active-student-count"] });
    toast.success("Student saved successfully");
  };
  const remove = async (student: Student) => {
    if (demo || deleting || loading || error) return;
    if (
      !window.confirm(
        `Permanently delete ${student.name}? Use Left instead if you need to retain their history.`,
      )
    )
      return;
    setDeleting(true);
    try {
      await deleteStudentProfile(student.id);
      const next = students.filter((s) => s.id !== student.id);
      setStudents(next);
      setSelected(null);
      void queryClient.invalidateQueries({ queryKey: ["dashboard", "active-student-count"] });
      toast.success("Student deleted successfully");
    } catch (err) {
      toast.error(
        err && typeof err === "object" && "message" in err
          ? String(err.message)
          : "Could not delete student.",
      );
    } finally {
      setDeleting(false);
    }
  };
  const archive = async (student: Student) => {
    if (archiving || loading || error) return;
    setArchiving(true);
    try {
      if (demo) {
        const next = students.map((s) =>
          s.id === student.id ? { ...s, status: "Left" as const } : s,
        );
        saveStudents(next);
        setStudents(next);
        setSelected(null);
        setStatus("Left");
        toast.info("Marked as Left in the local demo (not the school database).");
        return;
      }
      const saved = await archiveStudentProfile(student.id);
      const next = students.map((s) => (s.id === student.id ? saved : s));
      setStudents(next);
      setSelected(null);
      setStatus("Left");
      void queryClient.invalidateQueries({ queryKey: ["dashboard", "active-student-count"] });
      toast.success("Student marked as Left. Records have been kept.");
    } catch (err) {
      toast.error(
        err && typeof err === "object" && "message" in err
          ? String(err.message)
          : "Could not mark student as Left.",
      );
    } finally {
      setArchiving(false);
    }
  };
  if (selected)
    return (
      <StudentProfile
        s={selected}
        onBack={() => setSelected(null)}
        onSave={persist}
        onArchive={() => archive(selected)}
        onDelete={() => remove(selected)}
        deleting={deleting}
        archiving={archiving}
        demo={demo}
        isAdmin={isAdmin}
        canEdit={canEdit}
      />
    );

  return (
    <>
      <PageHeader
        title="Students"
        action={
          canEdit ? (
            <PrimaryButton disabled={loading || !!error} onClick={() => setAdding(true)}>
              + Add Student
            </PrimaryButton>
          ) : undefined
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
  onArchive,
  onDelete,
  deleting,
  archiving,
  demo,
  isAdmin,
  canEdit,
}: {
  s: Student;
  onBack: () => void;
  onSave: (s: Student) => Promise<void>;
  onArchive: () => Promise<void>;
  onDelete: () => Promise<void>;
  deleting: boolean;
  archiving: boolean;
  demo: boolean;
  isAdmin: boolean;
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const tel = s.phone.replace(/\D/g, "");
  return (
    <>
      <PageHeader
        title="Student profile"
        onBack={() => {
          if (!deleting) onBack();
        }}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {canEdit && (
              <PrimaryButton
                disabled={demo || deleting || archiving}
                onClick={() => setEditing(true)}
                className="flex items-center gap-2"
              >
                <Pencil className="h-4 w-4" />
                Edit
              </PrimaryButton>
            )}
            {isAdmin && s.status === "Active" && (
              <button
                type="button"
                disabled={demo || deleting || archiving || editing}
                onClick={() => setConfirmArchive(true)}
                className="flex h-11 items-center gap-2 rounded-[12px] border border-border px-3 text-[13px] font-bold text-ink disabled:opacity-50"
              >
                Mark as Left
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                disabled={demo || deleting || archiving || editing}
                onClick={() => void onDelete()}
                className="flex h-11 items-center gap-2 rounded-[12px] bg-expense-soft px-3 text-[13px] font-bold text-expense disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                {deleting ? "Deleting…" : "Delete"}
              </button>
            )}
          </div>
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
            {demo ? (
              <p className="text-[13px] text-muted-foreground">
                Sign in with a school account to manage private documents.
              </p>
            ) : (
              <StudentDocuments student={s} />
            )}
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
      {confirmArchive && (
        <Sheet title="Mark student as Left?" onClose={() => !archiving && setConfirmArchive(false)}>
          <p className="text-[13px] text-ink">
            Mark <strong>{s.name}</strong> as Left? They will be removed from active lists, but
            their profile, parent details and all records will be kept. Find them later using the
            Left filter.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={archiving}
              onClick={() => setConfirmArchive(false)}
              className="h-11 flex-1 rounded-[12px] border border-border text-[13px] font-bold text-ink disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={archiving}
              onClick={async () => {
                await onArchive();
                setConfirmArchive(false);
              }}
              className="h-11 flex-1 rounded-[12px] bg-primary text-[13px] font-bold text-primary-foreground disabled:opacity-50"
            >
              {archiving ? "Marking…" : "Mark as Left"}
            </button>
          </div>
        </Sheet>
      )}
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
    </>
  );
}
