
import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Plus,
  X,
  Search,
  RefreshCw,
  MessageCircle,
  Pencil,
  Trash2,
  Users,
  Phone,
  FileText,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";

import {
  classes,
  initials,
  type Student,
  type ClassName,
} from "@/data/students";
import { loadStudents, saveStudents } from "@/lib/student-store";

type FormMode = "add" | "edit";
type StudentStatus = Student["status"];

type StudentFormData = {
  name: string;
  className: ClassName;
  dob: string;
  joined: string;
  parent: string;
  phone: string;
  whatsapp: string;
  emergency: string;
  status: StudentStatus;
  activitiesText: string;
  documentsText: string;
  daycare: boolean;
};

const emptyForm = (): StudentFormData => ({
  name: "",
  className: classes[0],
  dob: "",
  joined: new Date().toLocaleDateString("en-GB"),
  parent: "",
  phone: "",
  whatsapp: "",
  emergency: "",
  status: "Active",
  activitiesText: "",
  documentsText: "",
  daycare: false,
});

function toForm(student?: Student): StudentFormData {
  if (!student) return emptyForm();

  return {
    name: student.name,
    className: student.className,
    dob: student.dob,
    joined: student.joined,
    parent: student.parent,
    phone: student.phone,
    whatsapp: student.whatsapp,
    emergency: student.emergency,
    status: student.status,
    activitiesText: student.activities.join(", "),
    documentsText: student.documents.join(", "),
    daycare: student.daycare,
  };
}

function splitItems(value: string): string[] {
  return [...new Set(
    value.split(",").map((item) => item.trim()).filter(Boolean)
  )];
}

function makeStudentId(students: Student[]): string {
  const numbers = students
    .map((student) => Number(student.id.replace(/\D/g, "")))
    .filter(Number.isFinite);

  return `S${Math.max(202600, ...numbers) + 1}`;
}

function formatDate(value: string): string {
  if (!value) return "—";

  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-border bg-card ${className}`}>
      {children}
    </div>
  );
}

function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="grid shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-bold text-primary"
    >
      {initials(name || "Student")}
    </div>
  );
}

function StatusPill({ status }: { status: StudentStatus }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
        status === "Active"
          ? "bg-income-soft text-income"
          : "bg-muted text-muted-foreground"
      }`}
    >
      {status}
    </span>
  );
}

function PageHeader({
  title,
  action,
  onBack,
}: {
  title: string;
  action?: ReactNode;
  onBack?: () => void;
}) {
  return (
    <header className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 items-center gap-2">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        )}
        <h1 className="truncate text-lg font-bold text-ink">{title}</h1>
      </div>
      {action}
    </header>
  );
}

function Chip({
  children,
  active,
  onClick,
}: {
  children: ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`whitespace-nowrap rounded-full border px-3 py-2 text-xs font-semibold ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-muted-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="block text-xs font-semibold text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}

function StatCard({
  title,
  value,
}: {
  title: string;
  value: number;
}) {
  return (
    <Card className="p-4">
      <p className="text-xs text-muted-foreground">{title}</p>
      <p className="mt-1 text-2xl font-bold text-ink">{value}</p>
    </Card>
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
      <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
        {title}
      </h2>
      {children}
    </Card>
  );
}

function Row({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex justify-between gap-3 border-b border-border/50 py-2 text-[13px] last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="max-w-[65%] break-words text-right font-semibold text-ink">
        {value || "—"}
      </span>
    </div>
  );
}

function StudentFormModal({
  mode,
  initial,
  error,
  daycare = false,
  onClose,
  onSave,
}: {
  mode: FormMode;
  initial?: Student;
  error: string;
  daycare?: boolean;
  onClose: () => void;
  onSave: (data: StudentFormData) => void;
}) {
  const [form, setForm] = useState<StudentFormData>(() =>
    toForm(initial)
  );

  const inputClass =
    "h-11 w-full rounded-xl border border-border bg-card px-3 text-[13px] outline-none focus:border-primary";

  function update<K extends keyof StudentFormData>(
    key: K,
    value: StudentFormData[K]
  ) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave({ ...form, daycare: daycare || form.daycare });
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-0 md:items-center md:p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-form-title"
        className="max-h-[92vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-2xl bg-card p-4 pb-6 md:rounded-2xl md:p-6"
      >
        <div className="flex items-center justify-between">
          <h2 id="student-form-title" className="font-bold text-ink">
            {mode === "add" ? "Add Student" : "Edit Student"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <Field label="Student name">
            <input
              className={inputClass}
              required
              minLength={2}
              maxLength={100}
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="Student name"
            />
          </Field>

          <Field label="Class">
            <select
              className={inputClass}
              value={form.className}
              onChange={(e) =>
                update("className", e.target.value as ClassName)
              }
            >
              {classes.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </Field>

          <Field label="Date of birth">
            <input
              className={inputClass}
              value={form.dob}
              onChange={(e) => update("dob", e.target.value)}
              placeholder="DD/MM/YYYY"
            />
          </Field>

          <Field label="Joining date">
            <input
              className={inputClass}
              value={form.joined}
              onChange={(e) => update("joined", e.target.value)}
              placeholder="DD/MM/YYYY"
            />
          </Field>

          <Field label="Parent / guardian">
            <input
              className={inputClass}
              value={form.parent}
              onChange={(e) => update("parent", e.target.value)}
              placeholder="Parent name"
            />
          </Field>

          <Field label="Phone number">
            <input
              className={inputClass}
              type="tel"
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
              placeholder="Phone number"
            />
          </Field>

          <Field label="WhatsApp number">
            <input
              className={inputClass}
              type="tel"
              value={form.whatsapp}
              onChange={(e) => update("whatsapp", e.target.value)}
              placeholder="Blank to use phone number"
            />
          </Field>

          <Field label="Emergency contact">
            <input
              className={inputClass}
              value={form.emergency}
              onChange={(e) => update("emergency", e.target.value)}
              placeholder="Emergency contact"
            />
          </Field>

          <Field label="Status">
            <select
              className={inputClass}
              value={form.status}
              onChange={(e) => update("status", e.target.value as StudentStatus)}
            >
              <option value="Active">Active</option>
              <option value="Left">Left</option>
            </select>
          </Field>

          <Field label="Activities (comma-separated)">
            <input
              className={inputClass}
              value={form.activitiesText}
              onChange={(e) => update("activitiesText", e.target.value)}
              placeholder="Dance, Music, Chess"
            />
          </Field>

          <Field label="Documents (comma-separated)">
            <input
              className={inputClass}
              value={form.documentsText}
              onChange={(e) => update("documentsText", e.target.value)}
              placeholder="Birth certificate, Aadhaar"
            />
          </Field>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.daycare}
              onChange={(e) => update("daycare", e.target.checked)}
            />
            Enrolled in daycare
          </label>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 flex-1 rounded-xl border border-border text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-11 flex-1 rounded-xl bg-primary text-sm font-bold text-primary-foreground"
            >
              {mode === "add" ? "Save Student" : "Save Changes"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

/* Named export used by DaycareAttendance.tsx */
export function AddStudent({
  daycare = false,
  onClose,
  onSave,
}: {
  daycare?: boolean;
  onClose: () => void;
  onSave: (student: Student) => void;
}) {
  const [error, setError] = useState("");

  function handleSave(data: StudentFormData) {
    if (data.name.trim().length < 2) {
      setError("Please enter a valid student name.");
      return;
    }

    const existing = loadStudents();

    const student: Student = {
      id: makeStudentId(existing),
      name: data.name.trim(),
      className: data.className,
      dob: data.dob.trim(),
      joined: data.joined.trim(),
      parent: data.parent.trim(),
      phone: data.phone.trim(),
      whatsapp: data.whatsapp.trim() || data.phone.trim(),
      emergency: data.emergency.trim(),
      status: data.status,
      documents: splitItems(data.documentsText),
      activities: splitItems(data.activitiesText),
      daycare: daycare || data.daycare,
    };

    onSave(student);
  }

  return (
    <StudentFormModal
      mode="add"
      daycare={daycare}
      error={error}
      onClose={onClose}
      onSave={handleSave}
    />
  );
}

function StudentProfile({
  student,
  onBack,
  onEdit,
  onDelete,
}: {
  student: Student;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const phone = student.phone.replace(/\D/g, "");
  const whatsapp = (student.whatsapp || student.phone).replace(/\D/g, "");

  return (
    <>
      <PageHeader
        title="Student profile"
        onBack={onBack}
        action={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onEdit}
              aria-label="Edit student"
              className="rounded-lg border border-border p-2"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label="Delete student"
              className="rounded-lg border border-border p-2 text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        }
      />

      <div className="page-content space-y-3 px-4 pb-6 pt-3">
        <Card className="flex flex-col items-center p-5 text-center">
          <Avatar name={student.name} size={72} />
          <p className="mt-2 text-lg font-bold text-ink">{student.name}</p>
          <p className="text-xs text-muted-foreground">
            {student.className} · ID {student.id}
          </p>
          <div className="mt-2"><StatusPill status={student.status} /></div>

          <div className="mt-4 grid w-full grid-cols-2 gap-2">
            <a
              href={phone ? `tel:${phone}` : undefined}
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary-soft text-sm font-bold text-primary"
            >
              <Phone className="h-4 w-4" /> Call
            </a>
            <a
              href={whatsapp ? `https://wa.me/${whatsapp}` : undefined}
              target="_blank"
              rel="noreferrer"
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-income-soft text-sm font-bold text-income"
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
          </div>
        </Card>

        <div className="grid gap-3 sm:grid-cols-2">
          <Section title="Student details">
            <Row label="Class" value={student.className} />
            <Row label="Date of birth" value={formatDate(student.dob)} />
            <Row label="Joining date" value={formatDate(student.joined)} />
            <Row label="Status" value={student.status} />
            <Row label="Daycare" value={student.daycare ? "Yes" : "No"} />
          </Section>

          <Section title="Parent & contact">
            <Row label="Parent" value={student.parent} />
            <Row label="Phone" value={student.phone} />
            <Row label="WhatsApp" value={student.whatsapp} />
            <Row label="Emergency contact" value={student.emergency} />
          </Section>

          <Section title="Documents">
            {student.documents.length ? student.documents.map((doc) => (
              <div key={doc} className="flex items-center gap-2 py-2 text-sm">
                <FileText className="h-4 w-4 text-primary" /> {doc}
              </div>
            )) : (
              <p className="text-sm text-muted-foreground">No documents added.</p>
            )}
          </Section>

          <Section title="Activities enrolled">
            <div className="flex flex-wrap gap-2">
              {student.activities.map((activity) => (
                <span key={activity} className="rounded-full bg-activity-soft px-3 py-1 text-xs font-semibold text-activity">
                  {activity}
                </span>
              ))}
              {student.daycare && (
                <span className="rounded-full bg-daycare-soft px-3 py-1 text-xs font-semibold text-daycare">
                  Daycare
                </span>
              )}
              {!student.activities.length && !student.daycare && (
                <span className="text-sm text-muted-foreground">No activities added.</span>
              )}
            </div>
          </Section>
        </div>
      </div>
    </>
  );
}

export default function Students() {
  const [students, setStudents] = useState<Student[]>(() => loadStudents());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<FormMode | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [notice, setNotice] = useState("");
  const [formError, setFormError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    setStudents(loadStudents());
  }, [refreshKey]);

  const selected = students.find((student) => student.id === selectedId);

  const filteredStudents = useMemo(() => {
    const search = query.trim().toLowerCase();

    return students.filter((student) => {
      const matchesSearch = [
        student.id,
        student.name,
        student.parent,
        student.phone,
        student.whatsapp,
      ].some((value) => String(value ?? "").toLowerCase().includes(search));

      return (
        matchesSearch &&
        (classFilter === "All" || student.className === classFilter) &&
        (statusFilter === "All" || student.status === statusFilter)
      );
    });
  }, [students, query, classFilter, statusFilter]);

  function persist(next: Student[]) {
    try {
      saveStudents(next);
      setStudents(next);
      setNotice("");
      return true;
    } catch {
      setNotice("Unable to save data. Check browser storage settings.");
      return false;
    }
  }

  function openAdd() {
    setEditingId(null);
    setFormError("");
    setFormMode("add");
  }

  function openEdit(student: Student) {
    setEditingId(student.id);
    setFormError("");
    setFormMode("edit");
  }

  function deleteStudent(student: Student) {
    if (!window.confirm(`Delete ${student.name} (${student.id})?`)) return;

    const next = students.filter((item) => item.id !== student.id);

    if (persist(next)) {
      setSelectedId(null);
      setNotice(`${student.name} deleted successfully.`);
    }
  }

  function saveStudent(data: StudentFormData) {
    if (data.name.trim().length < 2) {
      setFormError("Please enter a valid student name.");
      return;
    }

    const existing = students.find((item) => item.id === editingId);

    const student: Student = {
      id: existing?.id ?? makeStudentId(students),
      name: data.name.trim(),
      className: data.className,
      dob: data.dob.trim(),
      joined: data.joined.trim(),
      parent: data.parent.trim(),
      phone: data.phone.trim(),
      whatsapp: data.whatsapp.trim() || data.phone.trim(),
      emergency: data.emergency.trim(),
      status: data.status,
      activities: splitItems(data.activitiesText),
      documents: splitItems(data.documentsText),
      daycare: data.daycare,
    };

    const next = existing
      ? students.map((item) => item.id === existing.id ? student : item)
      : [...students, student];

    if (persist(next)) {
      setFormMode(null);
      setEditingId(null);
      setFormError("");
      setSelectedId(null);
      setNotice(existing ? "Student updated successfully." : "Student added successfully.");
    }
  }

  if (selected) {
    return (
      <>
        <StudentProfile
          student={selected}
          onBack={() => setSelectedId(null)}
          onEdit={() => openEdit(selected)}
          onDelete={() => deleteStudent(selected)}
        />

        {formMode && (
          <StudentFormModal
            mode={formMode}
            initial={formMode === "edit" ? students.find((s) => s.id === editingId) : undefined}
            error={formError}
            onClose={() => {
              setFormMode(null);
              setEditingId(null);
              setFormError("");
            }}
            onSave={saveStudent}
          />
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Students"
        action={
          <button
            type="button"
            onClick={openAdd}
            className="shrink-0 rounded-xl bg-primary px-3 py-2.5 text-xs font-bold text-primary-foreground"
          >
            <Plus className="mr-1 inline h-4 w-4" /> Add Student
          </button>
        }
      />

      <div className="page-content space-y-4 px-4 pb-6 pt-3">
        {notice && (
          <div role="status" className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-3 text-sm">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice("")} aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard title="Total students" value={students.length} />
          <StatCard title="Active students" value={students.filter((s) => s.status === "Active").length} />
          <StatCard title="Students left" value={students.filter((s) => s.status === "Left").length} />
        </div>

        <label className="flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, ID, parent or phone"
            className="min-w-0 w-full bg-transparent text-[13px] outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {(["All", ...classes] as const).map((item) => (
            <Chip key={item} active={classFilter === item} onClick={() => setClassFilter(item)}>
              {item}
            </Chip>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["All", "Active", "Left"] as const).map((item) => (
            <Chip key={item} active={statusFilter === item} onClick={() => setStatusFilter(item)}>
              {item}
            </Chip>
          ))}

          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            className="ml-auto inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Reload saved data
          </button>

          <span className="text-[11px] text-muted-foreground">
            {filteredStudents.length} students
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {filteredStudents.map((student) => (
            <Card key={student.id} className="flex min-w-0 items-center gap-2 p-3">
              <button
                type="button"
                onClick={() => setSelectedId(student.id)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <Avatar name={student.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-[13px] font-bold">{student.name}</p>
                    <StatusPill status={student.status} />
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {student.id} · {student.className}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {student.parent || "Parent not added"} · {student.phone || "No phone"}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>

              <a
                href={(student.whatsapp || student.phone).replace(/\D/g, "")
                  ? `https://wa.me/${(student.whatsapp || student.phone).replace(/\D/g, "")}`
                  : undefined}
                target="_blank"
                rel="noreferrer"
                aria-label={`WhatsApp ${student.name}`}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-income-soft text-income"
              >
                <MessageCircle className="h-4 w-4" />
              </a>

              <button type="button" onClick={() => openEdit(student)} aria-label={`Edit ${student.name}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border">
                <Pencil className="h-4 w-4" />
              </button>

              <button type="button" onClick={() => deleteStudent(student)} aria-label={`Delete ${student.name}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border text-destructive">
                <Trash2 className="h-4 w-4" />
              </button>
            </Card>
          ))}

          {!filteredStudents.length && (
            <div className="rounded-xl border border-dashed border-border py-10 text-center sm:col-span-2">
              <Users className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-semibold">No students found</p>
              <p className="mt-1 text-xs text-muted-foreground">Change filters or add a student.</p>
            </div>
          )}
        </div>
      </div>

      {formMode && (
        <StudentFormModal
          mode={formMode}
          initial={formMode === "edit" ? students.find((s) => s.id === editingId) : undefined}
          error={formError}
          onClose={() => {
            setFormMode(null);
            setEditingId(null);
            setFormError("");
          }}
          onSave={saveStudent}
        />
      )}
    </>
  );
}

/* Required named export used by the dashboard route */
export function StudentsModule() {
  return <Students />;
}
