import { useEffect, useMemo, useState } from "react";
import { Check, Pencil, Plus, Search, Trash2 } from "lucide-react";
import {
  Avatar,
  Card,
  Chip,
  Field,
  PageHeader,
  PrimaryButton,
  Sheet,
  inputCls,
  ConfirmDialog,
} from "@/components/shell/ui";
import { classes } from "@/data/students";
import {
  buildMessage,
  followUpStatus,
  sources,
  stages,
  templates,
  todayIso,
  type Enquiry,
  type Stage,
} from "@/data/enquiries";
import { createEnquiry, deleteEnquiry, loadEnquiries, updateEnquiry } from "@/lib/enquiry-store";

const stageCls: Record<Stage, string> = {
  "New Enquiry": "bg-primary-soft text-primary",
  Contacted: "bg-daycare-soft text-daycare",
  Visit: "bg-activity-soft text-activity",
  Trial: "bg-expense-soft text-expense",
  "Follow-up": "bg-expense-soft text-expense",
  Admission: "bg-income-soft text-income",
  Lost: "bg-muted text-muted-foreground",
};
const followUpCls = {
  Due: "bg-expense-soft text-expense",
  Completed: "bg-income-soft text-income",
  Overdue: "bg-pending-soft text-pending",
};
const dateLabel = (value: string) =>
  value
    ? new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";
const blankEnquiry = (): Omit<Enquiry, "id"> => ({
  parent: "",
  child: "",
  dob: "",
  phone: "",
  whatsapp: "",
  area: "",
  interestedClass: "Nursery",
  enquiryDate: todayIso(),
  expectedJoining: "",
  source: "Instagram",
  notes: "",
  nextFollowUp: todayIso(),
  followUpDone: false,
  stage: "New Enquiry",
});
const contactNumberIsValid = (value: string) => {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
};

export function AdmissionsModule({ initialTab }: { initialTab?: string | undefined } = {}) {
  const [list, setList] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"Pipeline" | "Follow-ups" | "Messages">(
    initialTab === "Follow-ups" ? "Follow-ups" : "Pipeline",
  );
  const [editing, setEditing] = useState<Enquiry | null>(null);
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Enquiry | null>(null);
  const [busy, setBusy] = useState(false);
  const open = list.find((enquiry) => enquiry.id === openId);

  async function refresh() {
    setError("");
    setLoading(true);
    try {
      setList(await loadEnquiries());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load enquiries.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);

  async function save(enquiry: Enquiry | Omit<Enquiry, "id">) {
    setBusy(true);
    setError("");
    try {
      const isExisting = "id" in enquiry && typeof enquiry.id === "string";
      const saved = isExisting ? await updateEnquiry(enquiry) : await createEnquiry(enquiry);
      setList((current) =>
        isExisting
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...current],
      );
      setAdding(false);
      setEditing(null);
      setOpenId(null);
      setTab("Pipeline");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save enquiry.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(enquiry: Enquiry) {
    setBusy(true);
    setError("");
    try {
      await deleteEnquiry(enquiry.id);
      setList((current) => current.filter((item) => item.id !== enquiry.id));
      setOpenId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to delete enquiry.");
    } finally {
      setBusy(false);
      setDeleteTarget(null);
    }
  }

  async function markDone(enquiry: Enquiry) {
    await save({ ...enquiry, followUpDone: true });
  }

  return (
    <>
      <PageHeader
        title="Admissions"
        action={
          <PrimaryButton onClick={() => setAdding(true)}>
            <Plus className="mr-1 h-4 w-4" />
            New Enquiry
          </PrimaryButton>
        }
      />
      <div className="page-content space-y-3 pt-3">
        <div className="grid grid-cols-3 rounded-[12px] bg-muted p-1">
          {(["Pipeline", "Follow-ups", "Messages"] as const).map((item) => (
            <button
              key={item}
              onClick={() => setTab(item)}
              className={`h-10 rounded-[10px] text-[12px] font-bold ${tab === item ? "bg-card text-primary shadow-card" : "text-muted-foreground"}`}
            >
              {item}
            </button>
          ))}
        </div>
        {error && (
          <Card
            role="alert"
            className="flex items-center justify-between gap-3 border border-destructive/30 p-3 text-sm text-destructive"
          >
            <span>{error}</span>
            <button className="font-bold underline" onClick={() => void refresh()}>
              Retry
            </button>
          </Card>
        )}
        {loading ? (
          <Card className="p-6 text-center text-sm text-muted-foreground">Loading enquiries…</Card>
        ) : tab === "Pipeline" ? (
          <Pipeline
            list={list}
            onOpen={setOpenId}
            onEdit={setEditing}
            onDelete={setDeleteTarget}
            busy={busy}
          />
        ) : tab === "Follow-ups" ? (
          <FollowUps list={list} onOpen={setOpenId} onDone={markDone} />
        ) : (
          <MessagePanel list={list} />
        )}
      </div>
      {adding && (
        <EnquiryForm
          title="New Enquiry"
          initial={blankEnquiry()}
          busy={busy}
          onClose={() => setAdding(false)}
          onSave={(value) => void save(value)}
        />
      )}
      {editing && (
        <EnquiryForm
          title="Edit Enquiry"
          initial={editing}
          busy={busy}
          onClose={() => setEditing(null)}
          onSave={(value) => void save({ ...value, id: editing.id })}
        />
      )}
      {open && (
        <EnquiryDetail
          enquiry={open}
          busy={busy}
          onClose={() => setOpenId(null)}
          onEdit={() => {
            setEditing(open);
            setOpenId(null);
          }}
          onDelete={() => setDeleteTarget(open)}
          onStage={(stage) => void save({ ...open, stage })}
          onDone={() => void markDone(open)}
        />
      )}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete enquiry?"
        description={
          deleteTarget ? `Delete the enquiry for ${deleteTarget.child}. This cannot be undone.` : ""
        }
        confirmLabel="Delete"
        destructive
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void remove(deleteTarget);
        }}
      />
    </>
  );
}

function EnquiryCard({
  enquiry,
  onOpen,
  onEdit,
  onDelete,
  busy,
}: {
  enquiry: Enquiry;
  onOpen: (id: string) => void;
  onEdit: () => void;
  onDelete: () => void;
  busy: boolean;
}) {
  return (
    <Card className="flex items-center gap-3 p-3">
      <button
        onClick={() => onOpen(enquiry.id)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <Avatar name={enquiry.child} size={40} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="truncate text-[13px] font-bold text-ink">{enquiry.child}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${stageCls[enquiry.stage]}`}
            >
              {enquiry.stage}
            </span>
          </span>
          <span className="block truncate text-[11px] text-muted-foreground">
            {enquiry.parent} · {enquiry.interestedClass} · {enquiry.area || "No area"}
          </span>
          <span className="block truncate text-[11px] text-muted-foreground">
            {enquiry.source} · Follow-up {dateLabel(enquiry.nextFollowUp)}
          </span>
        </span>
      </button>
      <div className="flex shrink-0 gap-1">
        <button
          aria-label={`Edit ${enquiry.child}`}
          disabled={busy}
          onClick={onEdit}
          className="grid h-10 w-10 place-items-center rounded-lg text-primary hover:bg-primary-soft"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          aria-label={`Delete ${enquiry.child}`}
          disabled={busy}
          onClick={onDelete}
          className="grid h-10 w-10 place-items-center rounded-lg text-destructive hover:bg-destructive/10"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </Card>
  );
}

function Pipeline({
  list,
  onOpen,
  onEdit,
  onDelete,
  busy,
}: {
  list: Enquiry[];
  onOpen: (id: string) => void;
  onEdit: (enquiry: Enquiry) => void;
  onDelete: (enquiry: Enquiry) => void;
  busy: boolean;
}) {
  const [stage, setStage] = useState<Stage | "All">("All");
  const [search, setSearch] = useState("");
  const shown = useMemo(
    () =>
      list.filter(
        (item) =>
          (stage === "All" || item.stage === stage) &&
          `${item.child} ${item.parent} ${item.phone} ${item.area}`
            .toLowerCase()
            .includes(search.toLowerCase()),
      ),
    [list, stage, search],
  );
  return (
    <>
      <label className="relative block">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          className={`${inputCls} pl-9`}
          aria-label="Search enquiries"
          placeholder="Search child, parent, phone or area"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>
      <div className="filter-strip flex gap-2 overflow-x-auto pb-1">
        {(["All", ...stages] as const).map((item) => (
          <Chip key={item} active={stage === item} onClick={() => setStage(item)}>
            {item} ·{" "}
            {item === "All" ? list.length : list.filter((enquiry) => enquiry.stage === item).length}
          </Chip>
        ))}
      </div>
      <div className="record-grid gap-2.5">
        {shown.map((enquiry) => (
          <EnquiryCard
            key={enquiry.id}
            enquiry={enquiry}
            onOpen={onOpen}
            onEdit={() => onEdit(enquiry)}
            onDelete={() => onDelete(enquiry)}
            busy={busy}
          />
        ))}
        {shown.length === 0 && (
          <p className="py-6 text-center text-[13px] text-muted-foreground">
            No enquiries match this filter.
          </p>
        )}
      </div>
    </>
  );
}

function FollowUps({
  list,
  onOpen,
  onDone,
}: {
  list: Enquiry[];
  onOpen: (id: string) => void;
  onDone: (enquiry: Enquiry) => void;
}) {
  const [filter, setFilter] = useState<"All" | "Due" | "Overdue" | "Completed">("All");
  const shown = list
    .filter(
      (item) => item.stage !== "Lost" && (filter === "All" || followUpStatus(item) === filter),
    )
    .sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp));
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {(["All", "Due", "Overdue", "Completed"] as const).map((item) => (
          <Chip key={item} active={filter === item} onClick={() => setFilter(item)}>
            {item}
          </Chip>
        ))}
      </div>
      <div className="record-grid gap-2.5">
        {shown.map((enquiry) => {
          const status = followUpStatus(enquiry);
          return (
            <Card key={enquiry.id} className="p-3">
              <button onClick={() => onOpen(enquiry.id)} className="w-full text-left">
                <span className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-ink">
                    {enquiry.parent} · {enquiry.child}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${followUpCls[status]}`}
                  >
                    {status}
                  </span>
                </span>
                <span className="mt-1 block text-[11px] text-muted-foreground">
                  {dateLabel(enquiry.nextFollowUp)} · {enquiry.stage}
                </span>
                {enquiry.notes && (
                  <span className="mt-1 block truncate text-[11px] text-ink">{enquiry.notes}</span>
                )}
              </button>
              {status !== "Completed" && (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <a
                    href={`tel:${enquiry.phone.replace(/\s/g, "")}`}
                    className="flex h-11 items-center justify-center rounded-[12px] bg-primary-soft text-[12px] font-bold text-primary"
                  >
                    Call
                  </a>
                  <button
                    onClick={() => onDone(enquiry)}
                    className="flex h-11 items-center justify-center gap-1 rounded-[12px] bg-income-soft text-[12px] font-bold text-income"
                  >
                    <Check className="h-4 w-4" />
                    Done
                  </button>
                </div>
              )}
            </Card>
          );
        })}
        {shown.length === 0 && (
          <p className="py-6 text-center text-[13px] text-muted-foreground">
            No follow-ups in this view.
          </p>
        )}
      </div>
    </>
  );
}

function EnquiryForm({
  title,
  initial,
  busy,
  onClose,
  onSave,
}: {
  title: string;
  initial: Enquiry | Omit<Enquiry, "id">;
  busy: boolean;
  onClose: () => void;
  onSave: (value: Omit<Enquiry, "id">) => void;
}) {
  const [form, setForm] = useState<Omit<Enquiry, "id">>(() => {
    const fields = { ...initial } as Partial<Enquiry>;
    delete fields.id;
    return fields as Omit<Enquiry, "id">;
  });
  const [sameWhatsapp, setSameWhatsapp] = useState(
    !initial.whatsapp || initial.whatsapp === initial.phone,
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const update = (key: keyof Omit<Enquiry, "id">, value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: "" }));
  };
  const fieldA11y = (name: string) => ({
    id: `enquiry-${name}`,
    "aria-invalid": Boolean(fieldErrors[name]),
    "aria-describedby": fieldErrors[name] ? `enquiry-${name}-error` : undefined,
  });
  function submit() {
    const errors: Record<string, string> = {};
    if (!form.parent.trim()) errors.parent = "Enter the parent or guardian name.";
    if (!form.child.trim()) errors.child = "Enter the child name.";
    if (!form.phone.trim()) errors.phone = "Enter a phone number.";
    else if (!contactNumberIsValid(form.phone))
      errors.phone = "Enter a valid phone number with 10 to 15 digits.";
    if (!sameWhatsapp && form.whatsapp.trim() && !contactNumberIsValid(form.whatsapp))
      errors.whatsapp = "Enter a valid WhatsApp number with 10 to 15 digits.";
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    onSave({ ...form, whatsapp: sameWhatsapp ? form.phone : form.whatsapp });
  }
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Field t="Parent name *" error={fieldErrors.parent} errorId="enquiry-parent-error">
            <input
              className={inputCls}
              {...fieldA11y("parent")}
              autoComplete="name"
              value={form.parent}
              onChange={(e) => update("parent", e.target.value)}
            />
          </Field>
          <Field t="Child name *" error={fieldErrors.child} errorId="enquiry-child-error">
            <input
              className={inputCls}
              {...fieldA11y("child")}
              value={form.child}
              onChange={(e) => update("child", e.target.value)}
            />
          </Field>
          <Field t="Phone *" error={fieldErrors.phone} errorId="enquiry-phone-error">
            <input
              className={inputCls}
              {...fieldA11y("phone")}
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
            />
          </Field>
          <Field t="Child date of birth">
            <input
              className={inputCls}
              type="date"
              value={form.dob}
              onChange={(e) => update("dob", e.target.value)}
            />
          </Field>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-[12px] text-ink">
          <input
            type="checkbox"
            checked={sameWhatsapp}
            onChange={(e) => setSameWhatsapp(e.target.checked)}
            className="h-5 w-5 accent-primary"
          />
          Use phone number for WhatsApp
        </label>
        {!sameWhatsapp && (
          <Field t="WhatsApp" error={fieldErrors.whatsapp} errorId="enquiry-whatsapp-error">
            <input
              className={inputCls}
              {...fieldA11y("whatsapp")}
              type="tel"
              value={form.whatsapp}
              onChange={(e) => update("whatsapp", e.target.value)}
            />
          </Field>
        )}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Field t="Area">
            <input
              className={inputCls}
              value={form.area}
              onChange={(e) => update("area", e.target.value)}
            />
          </Field>
          <Field t="Interested class">
            <select
              className={inputCls}
              value={form.interestedClass}
              onChange={(e) => update("interestedClass", e.target.value)}
            >
              {classes.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </Field>
          <Field t="Enquiry date">
            <input
              className={inputCls}
              type="date"
              value={form.enquiryDate}
              onChange={(e) => update("enquiryDate", e.target.value)}
            />
          </Field>
          <Field t="Expected joining">
            <input
              className={inputCls}
              type="date"
              value={form.expectedJoining}
              onChange={(e) => update("expectedJoining", e.target.value)}
            />
          </Field>
        </div>
        <Field t="Lead source">
          <select
            className={inputCls}
            value={form.source}
            onChange={(e) => update("source", e.target.value)}
          >
            {sources.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        <Field t="Pipeline stage">
          <select
            className={inputCls}
            value={form.stage}
            onChange={(e) => update("stage", e.target.value)}
          >
            {stages.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        <Field t="Next follow-up">
          <input
            className={inputCls}
            type="date"
            value={form.nextFollowUp}
            onChange={(e) => update("nextFollowUp", e.target.value)}
          />
        </Field>
        <Field t="Notes">
          <textarea
            className={`${inputCls} min-h-20 py-2`}
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
          />
        </Field>
        <PrimaryButton disabled={busy} className="w-full" onClick={submit}>
          {busy ? "Saving…" : "Save Enquiry"}
        </PrimaryButton>
      </div>
    </Sheet>
  );
}

function EnquiryDetail({
  enquiry,
  busy,
  onClose,
  onEdit,
  onDelete,
  onStage,
  onDone,
}: {
  enquiry: Enquiry;
  busy: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onStage: (stage: Stage) => void;
  onDone: () => void;
}) {
  return (
    <Sheet title={`${enquiry.child} · ${enquiry.parent}`} onClose={onClose}>
      <div className="space-y-3">
        <Field t="Pipeline stage">
          <div className="flex flex-wrap gap-1.5">
            {stages.map((stage) => (
              <Chip key={stage} active={enquiry.stage === stage} onClick={() => onStage(stage)}>
                {stage}
              </Chip>
            ))}
          </div>
        </Field>
        <Card className="space-y-2 p-3 text-sm">
          <p>
            <b>Phone:</b>{" "}
            <a className="text-primary underline" href={`tel:${enquiry.phone}`}>
              {enquiry.phone}
            </a>
          </p>
          <p>
            <b>WhatsApp:</b> {enquiry.whatsapp || enquiry.phone}
          </p>
          <p>
            <b>DOB:</b> {dateLabel(enquiry.dob)}
          </p>
          <p>
            <b>Area:</b> {enquiry.area || "—"}
          </p>
          <p>
            <b>Interested class:</b> {enquiry.interestedClass}
          </p>
          <p>
            <b>Lead source:</b> {enquiry.source}
          </p>
          <p>
            <b>Enquiry date:</b> {dateLabel(enquiry.enquiryDate)}
          </p>
          <p>
            <b>Expected joining:</b> {dateLabel(enquiry.expectedJoining)}
          </p>
          <p>
            <b>Next follow-up:</b> {dateLabel(enquiry.nextFollowUp)}
          </p>
          <p>
            <b>Notes:</b> {enquiry.notes || "—"}
          </p>
        </Card>
        <div className="grid grid-cols-2 gap-2">
          <PrimaryButton disabled={busy} onClick={onEdit}>
            <Pencil className="mr-1 h-4 w-4" />
            Edit
          </PrimaryButton>
          <PrimaryButton
            disabled={busy}
            variant="ghost"
            className="border border-destructive/30 text-destructive"
            onClick={onDelete}
          >
            <Trash2 className="mr-1 h-4 w-4" />
            Delete
          </PrimaryButton>
        </div>
        {!enquiry.followUpDone && (
          <PrimaryButton disabled={busy} className="w-full" onClick={onDone}>
            <Check className="mr-1 h-4 w-4" />
            Mark follow-up done
          </PrimaryButton>
        )}
      </div>
    </Sheet>
  );
}

function MessagePanel({ list }: { list: Enquiry[] }) {
  const [template, setTemplate] = useState<string>(templates[0]);
  const [id, setId] = useState(list[0]?.id ?? "");
  const [date, setDate] = useState(todayIso());
  const [extra, setExtra] = useState("");
  const [copied, setCopied] = useState(false);
  const enquiry = list.find((item) => item.id === id);
  const message = buildMessage(template, {
    parent: enquiry?.parent ?? "",
    child: enquiry?.child ?? "",
    date,
    extra,
  });
  return (
    <Card className="space-y-3 p-3">
      <Field t="Message template">
        <select className={inputCls} value={template} onChange={(e) => setTemplate(e.target.value)}>
          {templates.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Field t="Parent / child">
          <select className={inputCls} value={id} onChange={(e) => setId(e.target.value)}>
            {list.map((item) => (
              <option key={item.id} value={item.id}>
                {item.parent} · {item.child}
              </option>
            ))}
          </select>
        </Field>
        <Field t="Date">
          <input
            className={inputCls}
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
      </div>
      <Field t="Extra details">
        <input
          className={inputCls}
          value={extra}
          onChange={(e) => setExtra(e.target.value)}
          placeholder="Time, amount, event or announcement"
        />
      </Field>
      <textarea
        readOnly
        value={message}
        rows={6}
        className="w-full rounded-[12px] border border-border bg-muted p-3 text-[13px] text-ink"
      />
      <div className="grid grid-cols-2 gap-2">
        <button
          className="flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card text-sm font-bold"
          onClick={() => {
            void navigator.clipboard?.writeText(message);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <Check className="h-4 w-4" /> : null}
          {copied ? "Copied" : "Copy message"}
        </button>
        <a
          className="flex h-11 items-center justify-center rounded-xl bg-income-soft text-sm font-bold text-income"
          href={`https://wa.me/${(enquiry?.whatsapp || enquiry?.phone || "").replace(/\D/g, "")}?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
        >
          Open WhatsApp
        </a>
      </div>
    </Card>
  );
}
