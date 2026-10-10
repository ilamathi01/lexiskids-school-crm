
import { useEffect, useMemo, useState, type ReactNode } from "react";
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

// Spring Boot backend API
const API_URL = "http://localhost:8080/api/students";

// Backend student response
type BackendStudent = {
  id: number;
  studentName: string;
  className: string;
  dateOfBirth: string | null;
  joiningDate: string | null;
  status: string;
  parentId: number;
  emergencyContact?: string | null;
  emergencyContactName?: string | null;
};

// Convert backend data into the existing frontend Student format
function mapStudent(s: BackendStudent): Student {
  const status =
    s.status?.toUpperCase() === "LEFT" ? "Left" : "Active";

  return {
    id: String(s.id),
    name: s.studentName,
    className: s.className as ClassName,
    dob: s.dateOfBirth ?? "—",
    joined: s.joiningDate ?? "—",
    parent: "—",
    phone: "—",
    whatsapp: "—",
    emergency: s.emergencyContact ?? "—",
    status,
    documents: [],
    activities: [],
    daycare: false,
  };
}

export function StudentsModule() {
  const [students, setStudents] = useState<Student[]>([]);
  const [selected, setSelected] = useState<Student | null>(null);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");
  const [cls, setCls] = useState<ClassName | "All">("All");
  const [status, setStatus] = useState<"All" | "Active" | "Left">("All");

  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  // GET: Load students from Spring Boot
  async function loadStudents() {
    try {
      setApiError("");

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error(`Unable to load students: HTTP ${response.status}`);
      }

      const data: BackendStudent[] = await response.json();

      setStudents(data.map(mapStudent));
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : "Unable to connect to backend"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadStudents();
  }, []);

  const list = useMemo(
    () =>
      students.filter(
        (s) =>
          (cls === "All" || s.className === cls) &&
          (status === "All" || s.status === status) &&
          (s.name + s.parent + s.phone)
            .toLowerCase()
            .includes(q.toLowerCase())
      ),
    [students, q, cls, status]
  );

  if (selected) {
    return (
      <StudentProfile
        s={selected}
        onBack={() => setSelected(null)}
      />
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

      <div className="space-y-3 px-4 pt-3">
        {loading && (
          <p className="text-sm text-muted-foreground">
            Loading students...
          </p>
        )}

        {apiError && (
          <div className="rounded-xl border border-red-300 p-3 text-sm text-red-600">
            <p>{apiError}</p>
            <button
              type="button"
              onClick={() => void loadStudents()}
              className="mt-2 underline"
            >
              Retry
            </button>
          </div>
        )}

        <label className="flex h-11 items-center gap-2 rounded-[12px] border border-border bg-card px-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, parent or phone"
            className="w-full bg-transparent text-[13px] outline-none"
          />
        </label>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {(["All", ...classes] as const).map((c) => (
            <Chip
              key={c}
              active={cls === c}
              onClick={() => setCls(c)}
            >
              {c}
            </Chip>
          ))}
        </div>

        <div className="flex gap-2">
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

        <div className="grid gap-2.5 md:grid-cols-2">
          {list.map((s) => (
            <button
              key={s.id}
              type="button"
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

          {!loading && !apiError && list.length === 0 && (
            <p className="py-8 text-center text-[13px] text-muted-foreground">
              No students found.
            </p>
          )}
        </div>
      </div>

      {adding && (
        <AddStudent
          onClose={() => setAdding(false)}
          onSave={(student) => {
            setStudents((previous) => [student, ...previous]);
            setAdding(false);
          }}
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

      <div className="space-y-3 px-4 pt-3">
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

        <div className="grid gap-3 md:grid-cols-2">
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

function AddStudent({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (s: Student) => void;
}) {
  const [f, setF] = useState({
    name: "",
    className: "Nursery" as ClassName,
    dob: "",
    parent: "",
    phone: "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const field =
    "h-11 w-full rounded-[12px] border border-border bg-card px-3 text-[13px] outline-none focus:border-primary";

  // POST: Save student and parent through Spring Boot
  const save = async () => {
    if (!f.name.trim() || !f.parent.trim()) {
      setError("Student name and parent name are required.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          studentName: f.name.trim(),
          className: f.className,
          dateOfBirth: f.dob || null,
          parentName: f.parent.trim(),
          phone: f.phone.trim(),
        }),
      });

      if (!response.ok) {
        const details = await response.text();
        throw new Error(
          `Save failed: HTTP ${response.status}${details ? ` - ${details}` : ""}`
        );
      }

      const saved: BackendStudent = await response.json();

      onSave({
        ...mapStudent(saved),
        parent: f.parent.trim(),
        phone: f.phone.trim() || "—",
        whatsapp: f.phone.trim() || "—",
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save student"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center md:items-center"
      role="dialog"
      aria-label="Add student"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-ink/40"
      />

      <div className="relative w-full max-w-md space-y-3 rounded-t-[20px] bg-card p-4 pb-6 md:rounded-[20px]">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-ink">
            Add Student
          </h2>

          <button
            type="button"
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
          onChange={(e) =>
            setF({ ...f, name: e.target.value })
          }
          required
        />

        <select
          className={field}
          value={f.className}
          onChange={(e) =>
            setF({
              ...f,
              className: e.target.value as ClassName,
            })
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
          onChange={(e) =>
            setF({ ...f, dob: e.target.value })
          }
        />

        <input
          className={field}
          placeholder="Parent name"
          value={f.parent}
          onChange={(e) =>
            setF({ ...f, parent: e.target.value })
          }
          required
        />

        <input
          className={field}
          type="tel"
          placeholder="Phone / WhatsApp"
          value={f.phone}
          onChange={(e) =>
            setF({ ...f, phone: e.target.value })
          }
        />

        {error && (
          <p className="break-words text-sm text-red-500">
            {error}
          </p>
        )}

        <PrimaryButton
          onClick={() => void save()}
          className="w-full"
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Student"}
        </PrimaryButton>
      </div>
    </div>
  );
}
