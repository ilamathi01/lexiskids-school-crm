import { useEffect, useMemo, useState, type ReactNode } from "react";
import { loadStudents, saveStudents } from "@/lib/student-store";
import {
  Search,
  Phone,
  MessageCircle,
  FileText,
  ChevronRight,
  X,
} from "lucide-react";
import {
  classes,
  initialStudents,
  type ClassName,
  type Student,
} from "@/data/students";
import {
  Avatar,
  Card,
  Chip,
  PageHeader,
  PrimaryButton,
  StatusPill,
} from "@/components/shell/ui";

type AddStudentProps = {
  onClose: () => void;
  onSave: (student: Student) => void;
  daycare?: boolean;
};

export function StudentsModule() {
  const [students, setStudents] = useState<Student[]>(initialStudents);
  const [selected, setSelected] = useState<Student | null>(null);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");
  const [cls, setCls] = useState<ClassName | "All">("All");
  const [status, setStatus] = useState<"All" | "Active" | "Left">("All");

  useEffect(() => {
    setStudents(loadStudents());
  }, []);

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

  const handleAddStudent = (student: Student) => {
    const next = [student, ...students];
    saveStudents(next);
    setStudents(next);
    setAdding(false);
  };

  if (selected) {
    return (
      <StudentProfile s={selected} onBack={() => setSelected(null)} />
    );
  }

  return (
    <>
      <PageHeader
        title="Students"
        action={
          <PrimaryButton onClick={() => setAdding(true)}>
            + Add Student
          </PrimaryButton>
        }
      />

      <div className="page-content space-y-3 pt-3">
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
            <Chip
              key={s}
              active={status === s}
              onClick={() => setStatus(s)}
            >
              {s}
            </Chip>
          ))}
          <span className="ml-auto self-center text-[11px] text-muted-foreground">
            {list.length} students
          </span>
        </div>

        <div className="record-grid gap-2.5">
          {list.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelected(s)}
              className="text-left"
            >
              <Card className="flex items-center gap-3 p-3">
                <Avatar name={s.name} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[13px] font-bold text-ink">
                      {s.name}
                    </p>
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
            <p className="py-8 text-center text-[13px] text-muted-foreground">
              No students found.
            </p>
          )}
        </div>
      </div>

      {adding && (
        <AddStudent
          onClose={() => setAdding(false)}
          onSave={handleAddStudent}
        />
      )}
    </>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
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
      <span className="text-right font-semibold text-ink">{v}</span>
    </div>
  );
}

function StudentProfile({
  s,
  onBack,
}: {
  s: Student;
  onBack: () => void;
}) {
  const tel = s.phone.replace(/\D/g, "");

  return (
    <>
      <PageHeader title="Student profile" onBack={onBack} />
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
          </Section>

          <Section title="Parent & contact">
            <Row k="Parent" v={s.parent} />
            <Row k="Phone" v={s.phone} />
            <Row k="WhatsApp" v={s.whatsapp} />
            <Row k="Emergency" v={s.emergency} />
          </Section>

          <Section title="Documents">
            {s.documents.map((d) => (
              <div
                key={d}
                className="flex items-center gap-2 py-1.5 text-[13px] text-ink"
              >
                <FileText className="h-4 w-4 text-primary" />
                <span className="flex-1">{d}</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </div>
            ))}
          </Section>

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
    </>
  );
}

export function AddStudent({
  onClose,
  onSave,
  daycare = false,
}: AddStudentProps) {
  const [f, setF] = useState({
    name: "",
    className: "Nursery" as ClassName,
    dob: "",
    parent: "",
    phone: "",
  });

  const field =
    "h-11 w-full rounded-[12px] border border-border bg-card px-3 text-[13px] outline-none focus:border-primary";

  const save = () => {
    const name = f.name.trim();
    if (!name) return;

    const today = new Date().toLocaleDateString("en-GB");

    const student: Student = {
      id: `S${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      className: f.className,
      dob: f.dob ? f.dob.split("-").reverse().join("/") : "—",
      joined: today,
      parent: f.parent.trim() || "—",
      phone: f.phone.trim() || "—",
      whatsapp: f.phone.trim() || "—",
      emergency: "—",
      status: "Active",
      documents: [],
      activities: [],
      daycare,
    };

    onSave(student);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center md:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Add student"
    >
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-ink/40"
      />
      <div className="relative max-h-[92vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-[20px] bg-card p-4 pb-6 md:rounded-[20px]">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-ink">Add Student</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-11 w-11 place-items-center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <input
          className={field}
          placeholder="Student name"
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
        />

        <select
          className={field}
          value={f.className}
          onChange={(e) =>
            setF({ ...f, className: e.target.value as ClassName })
          }
        >
          {classes.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <input
          className={field}
          type="date"
          aria-label="Date of birth"
          value={f.dob}
          onChange={(e) => setF({ ...f, dob: e.target.value })}
        />

        <input
          className={field}
          placeholder="Parent name"
          value={f.parent}
          onChange={(e) => setF({ ...f, parent: e.target.value })}
        />

        <input
          className={field}
          type="tel"
          placeholder="Phone / WhatsApp"
          value={f.phone}
          onChange={(e) => setF({ ...f, phone: e.target.value })}
        />

        <PrimaryButton onClick={save} className="w-full">
          Save Student
        </PrimaryButton>
      </div>
    </div>
  );
}
