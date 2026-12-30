import { useEffect, useState } from "react";
import { MessageCircle, Check, Copy } from "lucide-react";
import {
  Avatar,
  Card,
  Chip,
  Field,
  PageHeader,
  PrimaryButton,
  Sheet,
  inputCls,
} from "@/components/shell/ui";
import { classes } from "@/data/students";
import {
  buildMessage,
  fmtDate,
  followUpStatus,
  sources,
  stages,
  templates,
  todayIso,
  type Enquiry,
  type Stage,
} from "@/data/enquiries";
import { toast } from "sonner";
import { hasLocalDemoSession } from "@/lib/local-demo";
import {
  deleteDemoEnquiry,
  deleteEnquiry,
  loadDemoEnquiries,
  loadEnquiries,
  saveDemoEnquiry,
  saveEnquiry,
} from "@/lib/enquiry-store";

const stageCls: Record<Stage, string> = {
  "New Enquiry": "bg-primary-soft text-primary",
  Contacted: "bg-daycare-soft text-daycare",
  Visit: "bg-activity-soft text-activity",
  Trial: "bg-expense-soft text-expense",
  "Follow-up": "bg-expense-soft text-expense",
  Admission: "bg-income-soft text-income",
  Lost: "bg-muted text-muted-foreground",
};
const fuCls = {
  Due: "bg-expense-soft text-expense",
  Completed: "bg-income-soft text-income",
  Overdue: "bg-pending-soft text-pending",
};

export function AdmissionsModule({
  initialTab,
  demo: demoProp,
}: {
  initialTab?: string | undefined;
  demo?: boolean;
} = {}) {
  const isDemo = Boolean(demoProp) || hasLocalDemoSession();
  const [list, setList] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"Pipeline" | "Follow-ups" | "Messages">(
    initialTab === "Follow-ups" ? "Follow-ups" : "Pipeline",
  );
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Enquiry | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = list.find((e) => e.id === openId);

  useEffect(() => {
    let mounted = true;
    if (isDemo) {
      setList(loadDemoEnquiries());
      setLoading(false);
      return;
    }

    async function fetchData() {
      try {
        const data = await loadEnquiries();

        if (mounted) {
          setList(data);
        }
      } catch (error) {
        console.error(error);
        toast.error(error instanceof Error ? error.message : "Unable to load enquiries");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchData();

    return () => {
      mounted = false;
    };
  }, [isDemo]);

  const update = async (e: Enquiry) => {
    const previous = list;

    setList((current) => current.map((x) => (x.id === e.id ? e : x)));

    try {
      const saved = isDemo ? saveDemoEnquiry(e) : await saveEnquiry(e);
      setList((current) => current.map((x) => (x.id === e.id ? saved : x)));
    } catch (error) {
      setList(previous);
      toast.error(error instanceof Error ? error.message : "Unable to update enquiry");
      console.error(error);
    }
  };

  const handleAddEnquiry = async (e: Enquiry) => {
    try {
      const saved = isDemo ? saveDemoEnquiry(e) : await saveEnquiry(e);

      setList((current) => [saved, ...current]);
      setAdding(false);
      setTab("Pipeline");

      toast.success("Enquiry saved successfully!");
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Unable to save enquiry");
    }
  };
  const handleEditEnquiry = async (e: Enquiry) => {
    try {
      const saved = isDemo ? saveDemoEnquiry(e) : await saveEnquiry(e);
      setList((current) => current.map((item) => (item.id === e.id ? saved : item)));
      setEditing(null);
      toast.success("Enquiry updated successfully!");
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Unable to update enquiry");
    }
  };

  const handleDeleteEnquiry = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this enquiry?")) return;
    try {
      if (isDemo) {
        deleteDemoEnquiry(id);
      } else {
        await deleteEnquiry(id);
      }
      setList((current) => current.filter((item) => item.id !== id));
      setOpenId(null);
      toast.success("Enquiry deleted successfully!");
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Unable to delete enquiry");
    }
  };

  return (
    <>
      <PageHeader
        title="Admissions"
        action={<PrimaryButton onClick={() => setAdding(true)}>+ New Enquiry</PrimaryButton>}
      />
      <div className="page-content space-y-3 pt-3">
        <div className="grid grid-cols-3 rounded-[12px] bg-muted p-1">
          {(["Pipeline", "Follow-ups", "Messages"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`h-10 rounded-[10px] text-[12px] font-bold ${tab === t ? "bg-card text-primary shadow-card" : "text-muted-foreground"}`}
            >
              {t}
            </button>
          ))}
        </div>
        {loading ? (
          <p className="py-8 text-center text-muted-foreground">Loading enquiries...</p>
        ) : (
          <>
            {tab === "Pipeline" && <Pipeline list={list} onOpen={setOpenId} />}

            {tab === "Follow-ups" && (
              <FollowUps
                list={list}
                onOpen={setOpenId}
                onDone={(e) => update({ ...e, followUpDone: true })}
              />
            )}

            {tab === "Messages" && <Messages list={list} />}
          </>
        )}
      </div>
      {adding && <EnquiryForm onClose={() => setAdding(false)} onSave={handleAddEnquiry} />}
      {editing && (
        <EnquiryForm
          key={editing.id}
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={handleEditEnquiry}
        />
      )}
      {open && !editing && (
        <EnquiryDetail
          e={open}
          onClose={() => setOpenId(null)}
          onChange={update}
          onEdit={() => setEditing(open)}
          onDelete={() => handleDeleteEnquiry(open.id)}
        />
      )}
    </>
  );
}

function EnquiryCard({ e, onOpen }: { e: Enquiry; onOpen: (id: string) => void }) {
  return (
    <button onClick={() => onOpen(e.id)} className="text-left">
      <Card className="flex items-center gap-3 p-3">
        <Avatar name={e.child} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-[13px] font-bold text-ink">{e.child}</p>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${stageCls[e.stage]}`}
            >
              {e.stage}
            </span>
          </div>
          <p className="truncate text-[11px] text-muted-foreground">
            {e.parent} · {e.interestedClass} · {e.area}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">
            {e.source} · Follow-up {fmtDate(e.nextFollowUp)}
          </p>
        </div>
      </Card>
    </button>
  );
}

function Pipeline({ list, onOpen }: { list: Enquiry[]; onOpen: (id: string) => void }) {
  const [stage, setStage] = useState<Stage | "All">("All");
  const shown = list.filter((e) => stage === "All" || e.stage === stage);
  return (
    <>
      <div className="filter-strip flex gap-2 overflow-x-auto pb-1">
        {(["All", ...stages] as const).map((s) => (
          <Chip key={s} active={stage === s} onClick={() => setStage(s)}>
            {s} · {s === "All" ? list.length : list.filter((e) => e.stage === s).length}
          </Chip>
        ))}
      </div>
      <div className="record-grid gap-2.5">
        {shown.map((e) => (
          <EnquiryCard key={e.id} e={e} onOpen={onOpen} />
        ))}
        {shown.length === 0 && (
          <p className="py-6 text-center text-[13px] text-muted-foreground">
            No enquiries in this stage.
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
  onDone: (e: Enquiry) => void;
}) {
  const [f, setF] = useState<"All" | "Due" | "Overdue" | "Completed">("All");
  const shown = list
    .filter((e) => e.stage !== "Lost" && (f === "All" || followUpStatus(e) === f))
    .sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp));
  return (
    <>
      <div className="flex gap-2">
        {(["All", "Due", "Overdue", "Completed"] as const).map((s) => (
          <Chip key={s} active={f === s} onClick={() => setF(s)}>
            {s}
          </Chip>
        ))}
      </div>
      <div className="record-grid gap-2.5">
        {shown.map((e) => {
          const st = followUpStatus(e);
          return (
            <Card key={e.id} className="p-3">
              <button onClick={() => onOpen(e.id)} className="w-full text-left">
                <div className="flex items-center gap-2">
                  <p className="min-w-0 flex-1 truncate text-[13px] font-bold text-ink">
                    {e.parent} · {e.child}
                  </p>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${fuCls[st]}`}
                  >
                    {st}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {fmtDate(e.nextFollowUp)} · {e.stage}
                </p>
                {e.notes && <p className="mt-1 truncate text-[11px] text-ink">{e.notes}</p>}
              </button>
              {st !== "Completed" && (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <a
                    href={`tel:${e.phone.replace(/\s/g, "")}`}
                    className="flex h-11 items-center justify-center rounded-[12px] bg-primary-soft text-[12px] font-bold text-primary"
                  >
                    Call
                  </a>
                  <button
                    onClick={() => onDone(e)}
                    className="flex h-11 items-center justify-center gap-1 rounded-[12px] bg-income-soft text-[12px] font-bold text-income"
                  >
                    <Check className="h-4 w-4" />
                    Mark done
                  </button>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}

function EnquiryForm({
  onClose,
  onSave,
  initial,
}: {
  onClose: () => void;
  onSave: (e: Enquiry) => Promise<void>;
  initial?: Enquiry;
}) {
  const [f, setF] = useState(
    initial
      ? {
          parent: initial.parent,
          child: initial.child,
          dob: initial.dob,
          phone: initial.phone,
          whatsapp: initial.whatsapp,
          area: initial.area,
          interestedClass: initial.interestedClass,
          enquiryDate: initial.enquiryDate,
          expectedJoining: initial.expectedJoining,
          source: initial.source,
          notes: initial.notes,
          nextFollowUp: initial.nextFollowUp,
        }
      : {
          parent: "",
          child: "",
          dob: "",
          phone: "",
          whatsapp: "",
          area: "",
          interestedClass: classes[0],
          enquiryDate: todayIso(),
          expectedJoining: "",
          source: "Instagram",
          notes: "",
          nextFollowUp: todayIso(),
        },
  );
  const [sameWa, setSameWa] = useState(!initial || initial.whatsapp === initial.phone);
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof f) => (ev: { target: { value: string } }) =>
    setF({ ...f, [k]: ev.target.value });
  const valid = f.parent.trim() && f.child.trim() && f.phone.trim();
  return (
    <Sheet title={initial ? "Edit Enquiry" : "New Enquiry"} onClose={onClose}>
      <div className="grid grid-cols-2 gap-2">
        <Field t="Parent name *">
          <input className={inputCls} value={f.parent} onChange={set("parent")} autoFocus />
        </Field>
        <Field t="Child name *">
          <input className={inputCls} value={f.child} onChange={set("child")} />
        </Field>
        <Field t="Phone *">
          <input className={inputCls} type="tel" value={f.phone} onChange={set("phone")} />
        </Field>
        <Field t="Child DOB">
          <input className={inputCls} type="date" value={f.dob} onChange={set("dob")} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-[12px] text-ink">
        <input
          type="checkbox"
          checked={sameWa}
          onChange={(e) => setSameWa(e.target.checked)}
          className="h-5 w-5 accent-primary"
        />
        WhatsApp same as phone
      </label>
      {!sameWa && (
        <Field t="WhatsApp">
          <input className={inputCls} type="tel" value={f.whatsapp} onChange={set("whatsapp")} />
        </Field>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Field t="Area">
          <input className={inputCls} value={f.area} onChange={set("area")} />
        </Field>
        <Field t="Interested class">
          <select className={inputCls} value={f.interestedClass} onChange={set("interestedClass")}>
            {classes.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field t="Enquiry date">
          <input
            className={inputCls}
            type="date"
            value={f.enquiryDate}
            onChange={set("enquiryDate")}
          />
        </Field>
        <Field t="Expected joining">
          <input
            className={inputCls}
            type="date"
            value={f.expectedJoining}
            onChange={set("expectedJoining")}
          />
        </Field>
      </div>
      <Field t="Source">
        <div className="flex flex-wrap gap-1.5">
          {sources.map((s) => (
            <Chip key={s} active={f.source === s} onClick={() => setF({ ...f, source: s })}>
              {s}
            </Chip>
          ))}
        </div>
      </Field>
      <Field t="Next follow-up">
        <input
          className={inputCls}
          type="date"
          value={f.nextFollowUp}
          onChange={set("nextFollowUp")}
        />
      </Field>
      <Field t="Notes">
        <input
          className={inputCls}
          value={f.notes}
          onChange={set("notes")}
          placeholder="Optional"
        />
      </Field>
      <PrimaryButton
        className={`w-full ${valid ? "" : "opacity-50"}`}
        onClick={async () => {
          if (!valid || saving) return;
          setSaving(true);
          try {
            await onSave({
              ...initial,
              ...f,
              id: initial?.id ?? crypto.randomUUID(),
              whatsapp: sameWa ? f.phone : f.whatsapp,
              stage: initial?.stage ?? "New Enquiry",
              followUpDone:
                initial && initial.nextFollowUp === f.nextFollowUp ? initial.followUpDone : false,
            });
          } finally {
            setSaving(false);
          }
        }}
      >
        {saving ? "Saving..." : initial ? "Save Changes" : "Save Enquiry"}
      </PrimaryButton>
    </Sheet>
  );
}

function EnquiryDetail({
  e,
  onClose,
  onChange,
  onEdit,
  onDelete,
}: {
  e: Enquiry;
  onClose: () => void;
  onChange: (e: Enquiry) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const adm = e.admission ?? {
    date: todayIso(),
    className: e.interestedClass,
    joiningDate: e.expectedJoining,
    notes: "",
  };
  const setAdm = (k: keyof typeof adm, v: string) =>
    onChange({ ...e, admission: { ...adm, [k]: v } });
  const Row = ({ k, v }: { k: string; v: string }) => (
    <div className="flex justify-between gap-3 py-1 text-[13px]">
      <span className="text-muted-foreground">{k}</span>
      <span className="text-right font-semibold text-ink">{v || "—"}</span>
    </div>
  );
  return (
    <Sheet title={`${e.child} · ${e.parent}`} onClose={onClose}>
      <Field t="Stage">
        <div className="flex flex-wrap gap-1.5">
          {stages.map((s) => (
            <Chip
              key={s}
              active={e.stage === s}
              onClick={() =>
                onChange({ ...e, stage: s, admission: s === "Admission" ? adm : e.admission })
              }
            >
              {s}
            </Chip>
          ))}
        </div>
      </Field>
      {e.stage === "Admission" && (
        <Card className="space-y-2 bg-income-soft p-3">
          <p className="text-[12px] font-bold text-income">Admission details</p>
          <div className="grid grid-cols-2 gap-2">
            <Field t="Admission date">
              <input
                className={inputCls}
                type="date"
                value={adm.date}
                onChange={(ev) => setAdm("date", ev.target.value)}
              />
            </Field>
            <Field t="Class">
              <select
                className={inputCls}
                value={adm.className}
                onChange={(ev) => setAdm("className", ev.target.value)}
              >
                {classes.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field t="Joining date">
            <input
              className={inputCls}
              type="date"
              value={adm.joiningDate}
              onChange={(ev) => setAdm("joiningDate", ev.target.value)}
            />
          </Field>
          <Field t="Notes">
            <input
              className={inputCls}
              value={adm.notes}
              onChange={(ev) => setAdm("notes", ev.target.value)}
            />
          </Field>
        </Card>
      )}
      <div>
        <Row k="Phone" v={e.phone} />
        <Row k="WhatsApp" v={e.whatsapp} />
        <Row k="Child DOB" v={fmtDate(e.dob)} />
        <Row k="Area" v={e.area} />
        <Row k="Interested class" v={e.interestedClass} />
        <Row k="Source" v={e.source} />
        <Row k="Enquiry date" v={fmtDate(e.enquiryDate)} />
        <Row k="Expected joining" v={fmtDate(e.expectedJoining)} />
        <Row k="Notes" v={e.notes} />
      </div>
      <Field t="Next follow-up">
        <input
          className={inputCls}
          type="date"
          value={e.nextFollowUp}
          onChange={(ev) => onChange({ ...e, nextFollowUp: ev.target.value, followUpDone: false })}
        />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="h-11 rounded-[12px] bg-primary-soft text-[12px] font-bold text-primary"
          onClick={onEdit}
        >
          Edit Enquiry
        </button>
        <button
          type="button"
          className="h-11 rounded-[12px] bg-pending-soft text-[12px] font-bold text-pending"
          onClick={onDelete}
        >
          Delete Enquiry
        </button>
      </div>
      <PrimaryButton className="w-full" onClick={onClose}>
        Done
      </PrimaryButton>
    </Sheet>
  );
}

export type Recipient = { id: string; parent: string; child: string; whatsapp: string };

export function Messages({ list }: { list?: Recipient[] } = {}) {
  const [t, setT] = useState<string>(templates[0]);
  const [selectedId, setSelectedId] = useState("");
  const [name, setName] = useState("");
  const [child, setChild] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [date, setDate] = useState(todayIso());
  const [extra, setExtra] = useState("");
  const [copied, setCopied] = useState(false);

  // Normalize WhatsApp number
  const digits = whatsapp.replace(/\D/g, "");

  const normalizedNumber =
    digits.length === 10
      ? `91${digits}`
      : digits.length === 11 && digits.startsWith("0")
        ? `91${digits.slice(1)}`
        : digits;

  const validNumber = normalizedNumber.length >= 11 && normalizedNumber.length <= 15;

  // Build message using manually entered name
  const text = buildMessage(t, {
    parent: name.trim(),
    child: child.trim(),
    date,
    extra,
  });

  const whatsappUrl = `https://wa.me/${normalizedNumber}?text=${encodeURIComponent(text)}`;

  const handleWhatsApp = () => {
    if (!name.trim()) {
      alert("Please enter parent / contact name.");
      return;
    }

    if (!validNumber) {
      alert("Please enter a valid WhatsApp number.");
      return;
    }

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      alert("Unable to copy message.");
    }
  };

  return (
    <Card className="max-w-4xl mx-auto space-y-4 p-4 md:p-5">
      {list && list.length > 0 && (
        <Field t="Saved student / enquiry contact">
          <select
            className={inputCls}
            value={selectedId}
            onChange={(ev) => {
              const id = ev.target.value;
              setSelectedId(id);
              const match = list.find((item) => item.id === id);
              if (match) {
                setName(match.parent);
                setChild(match.child.replace(/\s*\([^)]*\)\s*$/, ""));
                setWhatsapp(match.whatsapp);
              }
            }}
          >
            <option value="">Choose saved contact or type manually below</option>
            {list.map((item) => (
              <option key={item.id} value={item.id}>
                {item.parent} · {item.child} ({item.whatsapp || "No number"})
              </option>
            ))}
          </select>
        </Field>
      )}
      {/* Template - Full Width */}
      <Field t="Template">
        <select className={inputCls} value={t} onChange={(ev) => setT(ev.target.value)}>
          {templates.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </Field>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field t="Parent / Contact Name *">
          <input
            className={inputCls}
            placeholder="Enter parent name"
            value={name}
            onChange={(ev) => setName(ev.target.value)}
          />
        </Field>

        <Field t="Child Name (Optional)">
          <input
            className={inputCls}
            placeholder="Enter child name"
            value={child}
            onChange={(ev) => setChild(ev.target.value)}
          />
        </Field>

        <Field t="WhatsApp Number *">
          <input
            className={inputCls}
            type="tel"
            inputMode="numeric"
            placeholder="Enter mobile number"
            value={whatsapp}
            onChange={(ev) => setWhatsapp(ev.target.value.replace(/[^\d+\s-]/g, ""))}
          />
          <p className="mt-1 text-[10px] text-muted-foreground">
            Enter 10-digit Indian number or include country code.
          </p>
        </Field>

        <Field t="Date">
          <input
            className={inputCls}
            type="date"
            value={date}
            onChange={(ev) => setDate(ev.target.value)}
          />
        </Field>
      </div>

      {/* Extra - Full Width */}
      <Field t="Extra (time, amount, event, announcement)">
        <input
          className={inputCls}
          value={extra}
          onChange={(ev) => setExtra(ev.target.value)}
          placeholder="Enter additional details"
        />
      </Field>

      {/* Message Preview */}
      <Field t="Message Preview">
        <textarea
          readOnly
          value={text}
          rows={5}
          className="w-full rounded-[12px] border border-border bg-muted p-3 text-[13px] text-ink outline-none"
        />
      </Field>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={handleCopy}
          className="flex h-11 items-center justify-center gap-2 rounded-[12px] bg-primary-soft text-[13px] font-bold text-primary"
        >
          <Copy className="h-4 w-4" />
          {copied ? "Copied" : "Copy"}
        </button>

        <button
          onClick={handleWhatsApp}
          className="flex h-11 items-center justify-center gap-2 rounded-[12px] bg-income-soft text-[13px] font-bold text-income"
        >
          <MessageCircle className="h-4 w-4" />
          Open WhatsApp
        </button>
      </div>
    </Card>
  );
}
