import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Phone, Pencil, FileText, Download, Printer, Paperclip } from "lucide-react";
import {
  Avatar,
  Card,
  Chip,
  ConfirmDialog,
  Field,
  PageHeader,
  PrimaryButton,
  Sheet,
  inputCls,
} from "@/components/shell/ui";
import { salaryOf, staffStatuses } from "@/data/staff";
import { inr, paymentMethods } from "@/data/fees";
import { fmtDate, todayIso } from "@/data/enquiries";
import {
  addStaff,
  newStaff,
  createPayslip,
  deleteStaff,
  defaultSalaryParts,
  listPayslips,
  loadStaff,
  loadStaffAttendance,
  payslipTotals,
  saveStaff,
  saveStaffAttendance,
  staffFileUrl,
  uploadStaffFile,
  type Payslip,
  type PayslipSnapshot,
  type SalaryParts,
  type StaffRecord,
} from "@/lib/staff-store";
import { downloadPayslip, printPayslip, viewPayslip } from "@/lib/payslip-pdf";
import { apiRequest } from "@/api";

type StaffStatus = (typeof staffStatuses)[number];
const markCls: Record<StaffStatus, string> = {
  Present: "bg-income text-primary-foreground",
  Absent: "bg-pending text-primary-foreground",
  Leave: "bg-expense text-primary-foreground",
  Late: "bg-activity text-primary-foreground",
};
const tabs = ["Profiles", "Attendance", "Leave", "Salary", "Users"] as const;
const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

function StaffPhoto({ s, size }: { s: StaffRecord; size: number }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    setUrl(null);
    if (s.photoPath)
      staffFileUrl(s.photoPath)
        .then((u) => on && setUrl(u))
        .catch(() => {});
    return () => {
      on = false;
    };
  }, [s.photoPath]);
  return url ? (
    <img
      src={url}
      alt={s.name}
      style={{ width: size, height: size }}
      className="shrink-0 rounded-full object-cover"
    />
  ) : (
    <Avatar name={s.name} size={size} />
  );
}

export function StaffModule() {
  const [staff, setStaff] = useState<StaffRecord[]>([]);
  const activeStaff = useMemo(() => staff.filter((s) => s.status === "Active"), [staff]);
  const [canManage, setCanManage] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Profiles");
  const [attendanceDirty, setAttendanceDirty] = useState(false);
  const [attendanceSaving, setAttendanceSaving] = useState(false);
  const [pendingTab, setPendingTab] = useState<(typeof tabs)[number] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<StaffRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StaffRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [paying, setPaying] = useState<StaffRecord | null>(null);
  const [slipFor, setSlipFor] = useState<string | null>(null);
  const [historyFor, setHistoryFor] = useState<StaffRecord | null>(null);
  const [users, setUsers] = useState<
    Array<{ id: number; username: string; fullName: string; role: string; active: boolean }>
  >([]);
  const [roleError, setRoleError] = useState("");
  const isAdmin = window.sessionStorage.getItem("schoolCrmRole") === "ADMIN";
  useEffect(() => {
    loadStaff()
      .then((r) => {
        setStaff(r.staff);
        setCanManage(r.canManage);
      })
      .catch((e) => setLoadError(errMsg(e)))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    if (!isAdmin) return;
    apiRequest<
      Array<{ id: number; username: string; fullName: string; role: string; active: boolean }>
    >("/admin/users")
      .then(setUsers)
      .catch((error) =>
        setRoleError(error instanceof Error ? error.message : "Unable to load users."),
      );
  }, [isAdmin]);
  const persist = async (s: StaffRecord) => {
    const saved = await saveStaff(s);
    setStaff((all) => all.map((x) => (x.id === saved.id ? saved : x)));
  };
  const open = staff.find((s) => s.id === openId);
  const visibleTabs = canManage
    ? tabs.filter((t) => t !== "Users" || isAdmin)
    : tabs.filter((t) => t !== "Salary" && t !== "Users");

  return (
    <>
      <PageHeader title="Staff" />
      <div className="page-content space-y-3 pt-3">
        <div
          className={`grid rounded-[12px] bg-muted p-1 ${canManage ? "grid-cols-4" : "grid-cols-3"}`}
        >
          {visibleTabs.map((t) => (
            <button
              key={t}
              disabled={attendanceSaving}
              onClick={() => {
                if (tab === "Attendance" && t !== tab && attendanceDirty) setPendingTab(t);
                else setTab(t);
              }}
              className={`h-10 rounded-[10px] text-[12px] font-bold ${tab === t ? "bg-card text-primary shadow-card" : "text-muted-foreground"}`}
            >
              {t}
            </button>
          ))}
        </div>
        {loading && <p className="text-[12px] text-muted-foreground">Loading staff…</p>}
        {loadError && (
          <p className="rounded-[12px] bg-pending-soft p-3 text-[12px] text-pending">
            Could not load staff: {loadError}
          </p>
        )}
        {tab === "Profiles" && canManage && (
          <PrimaryButton
            className="w-full"
            onClick={() => {
              setIsNew(true);
              setEditing(newStaff(staff));
            }}
          >
            + Add Staff
          </PrimaryButton>
        )}
        {tab === "Profiles" && (
          <div className="record-grid gap-2.5">
            {staff.map((s) => (
              <button key={s.id} onClick={() => setOpenId(s.id)} className="text-left">
                <Card className="flex items-center gap-3 p-3">
                  <StaffPhoto s={s} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[13px] font-bold text-ink">{s.name}</p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${s.status === "Active" ? "bg-income-soft text-income" : "bg-muted text-muted-foreground"}`}
                      >
                        {s.status}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {s.employeeId} · {s.role}
                      {s.department ? ` · ${s.department}` : ""} · Joined {fmtDate(s.joined)}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {s.phone}
                      {canManage ? ` · ${inr(s.basic)}/mo` : ""}
                    </p>
                  </div>
                </Card>
              </button>
            ))}
            {!loading && !loadError && staff.length === 0 && (
              <p className="py-6 text-center text-[13px] text-muted-foreground">
                No staff records found. Add a staff profile to get started.
              </p>
            )}
          </div>
        )}
        {tab === "Attendance" && (
          <StaffAttendance
            staff={activeStaff}
            onDirtyChange={setAttendanceDirty}
            onSavingChange={setAttendanceSaving}
          />
        )}
        {tab === "Leave" && <LeaveTracking staff={staff} />}
        {tab === "Salary" && canManage && (
          <>
            <PrimaryButton
              className="w-full"
              onClick={() => setSlipFor(staff.find((s) => s.status === "Active")?.id ?? "")}
            >
              <FileText className="mr-1 inline h-4 w-4" />
              Generate Payslip
            </PrimaryButton>
            <div className="record-grid gap-2.5">
              {staff
                .filter((s) => s.status === "Active")
                .map((s) => (
                  <SalaryCard
                    key={s.id}
                    s={s}
                    onPay={() => setPaying(s)}
                    onSlip={() => setSlipFor(s.id)}
                    onHistory={() => setHistoryFor(s)}
                  />
                ))}
            </div>
          </>
        )}
        {tab === "Users" && isAdmin && (
          <div className="space-y-2">
            {roleError && (
              <p
                role="alert"
                className="rounded-[12px] bg-pending-soft p-3 text-[12px] text-pending"
              >
                {roleError}
              </p>
            )}
            {users.map((user) => (
              <Card key={user.id} className="p-3">
                <div className="flex items-center gap-3">
                  <Avatar name={user.fullName || user.username} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-ink">
                      {user.fullName || user.username}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {user.username} · {user.active ? "Active" : "Pending"}
                    </p>
                  </div>
                  <select
                    aria-label={`Role for ${user.username}`}
                    className="h-11 max-w-[120px] rounded-[10px] border border-border bg-card px-2 text-[12px]"
                    value={user.role}
                    disabled={user.username === window.sessionStorage.getItem("schoolCrmUsername")}
                    onChange={async (event) => {
                      const role = event.target.value;
                      try {
                        await apiRequest<{ message: string }>(`/admin/users/${user.id}/role`, {
                          method: "PATCH",
                          body: JSON.stringify({ role }),
                        });
                        setUsers((current) =>
                          current.map((item) => (item.id === user.id ? { ...item, role } : item)),
                        );
                        toast.success("User role updated");
                      } catch (error) {
                        toast.error(
                          error instanceof Error ? error.message : "Could not update role.",
                        );
                      }
                    }}
                  >
                    <option value="ADMIN">Admin</option>
                    <option value="TEACHER">Teacher</option>
                    <option value="OFFICE">Office</option>
                  </select>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {open && (
        <Sheet title={open.name} onClose={() => setOpenId(null)}>
          <div className="flex items-center gap-3">
            <StaffPhoto s={open} size={56} />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-bold text-ink">
                {open.role}
                {open.department ? ` · ${open.department}` : ""}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {open.employeeId} · Joined {fmtDate(open.joined)} · {open.status}
              </p>
            </div>
            <a
              href={`tel:${open.phone.replace(/\s/g, "")}`}
              aria-label="Call"
              className="grid h-11 w-11 place-items-center rounded-full bg-primary-soft text-primary"
            >
              <Phone className="h-4 w-4" />
            </a>
          </div>
          {canManage && (
            <PrimaryButton
              variant="ghost"
              className="w-full border border-border font-bold text-primary"
              onClick={() => {
                setEditing(open);
                setOpenId(null);
              }}
            >
              <Pencil className="mr-1 inline h-4 w-4" />
              Edit Profile
            </PrimaryButton>
          )}
          {canManage && (
            <PrimaryButton
              variant="ghost"
              className="w-full border border-border font-bold text-destructive"
              onClick={() => setDeleteTarget(open)}
            >
              Delete Staff
            </PrimaryButton>
          )}
          <div className="text-[12px]">
            {(
              [
                ["Email", open.email],
                ["Address", open.address],
                ["Date of birth", open.dob && fmtDate(open.dob)],
                ["Gender", open.gender],
                ["Qualification", open.qualification],
                ["Emergency contact", open.emergencyContact],
                ...(canManage
                  ? [
                      [
                        "Bank",
                        [
                          open.bankName,
                          open.bankAccount && `A/c ••${open.bankAccount.slice(-4)}`,
                          open.ifsc,
                        ]
                          .filter(Boolean)
                          .join(" · "),
                      ],
                    ]
                  : []),
              ] as [string, string][]
            )
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <Line key={k} k={k} v={v} />
              ))}
          </div>
          {canManage && open.documents.length > 0 && (
            <div className="space-y-1">
              {open.documents.map((d) => (
                <DocLink key={d.path} d={d} />
              ))}
            </div>
          )}
          <div className="grid grid-cols-4 gap-2 text-center">
            {(
              [
                ["Present", open.present, "bg-income-soft text-income"],
                ["Absent", open.absent, "bg-pending-soft text-pending"],
                ["Leave", open.leave, "bg-expense-soft text-expense"],
                ["Late", open.late, "bg-activity-soft text-activity"],
              ] as const
            ).map(([l, n, c]) => (
              <div key={l} className={`rounded-[12px] py-2 ${c}`}>
                <p className="text-[15px] font-bold">{n}</p>
                <p className="text-[10px] font-semibold">{l}</p>
              </div>
            ))}
          </div>
          {canManage && (
            <>
              <p className="text-[12px] font-bold text-ink">Salary · this month</p>
              <SalaryBreakdown s={open} />
              {!open.paid && (
                <PrimaryButton
                  className="w-full"
                  onClick={() => {
                    setPaying(open);
                    setOpenId(null);
                  }}
                >
                  Record Salary Payment
                </PrimaryButton>
              )}
            </>
          )}
        </Sheet>
      )}
      {editing && (
        <EditStaff
          s={editing}
          isNew={isNew}
          onClose={() => {
            setEditing(null);
            setIsNew(false);
          }}
          onDelete={() => setDeleteTarget(editing)}
          onSave={async (s) => {
            if (isNew) {
              const added = await addStaff(s);
              setStaff((all) => [...all, added]);
              setOpenId(added.id);
            } else await persist(s);
            setEditing(null);
            setIsNew(false);
            toast.success(isNew ? "Staff added" : "Staff profile updated");
          }}
        />
      )}
      {paying && (
        <SalaryPayment
          s={paying}
          onClose={() => setPaying(null)}
          onSave={async (s) => {
            try {
              await persist(s);
              setPaying(null);
              toast.success("Salary payment saved");
            } catch (e) {
              toast.error(errMsg(e));
            }
          }}
        />
      )}
      {slipFor !== null && (
        <GeneratePayslip
          staff={staff.filter((s) => s.status === "Active")}
          initialId={slipFor}
          onClose={() => setSlipFor(null)}
        />
      )}
      {historyFor && <PayslipHistory s={historyFor} onClose={() => setHistoryFor(null)} />}
      <ConfirmDialog
        open={pendingTab !== null}
        title="Discard unsaved attendance?"
        description="Changing the tab will discard unsaved staff attendance changes."
        confirmLabel="Discard"
        destructive
        onCancel={() => setPendingTab(null)}
        onConfirm={() => {
          if (pendingTab) setTab(pendingTab);
          setAttendanceDirty(false);
          setPendingTab(null);
        }}
      />
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete staff?"
        description={
          deleteTarget ? `Permanently delete ${deleteTarget.name}? This cannot be undone.` : ""
        }
        confirmLabel="Delete"
        destructive
        busy={deleting}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={async () => {
          if (!deleteTarget || deleting) return;
          setDeleting(true);
          try {
            await deleteStaff(deleteTarget.id);
            setStaff((all) => all.filter((s) => s.id !== deleteTarget.id));
            setOpenId(null);
            setEditing(null);
            setIsNew(false);
            setDeleteTarget(null);
            toast.success("Staff deleted");
          } catch (e) {
            toast.error(errMsg(e));
          } finally {
            setDeleting(false);
          }
        }}
      />
    </>
  );
}

function DocLink({ d }: { d: { name: string; path: string } }) {
  return (
    <button
      onClick={() =>
        staffFileUrl(d.path)
          .then((u) => window.open(u, "_blank"))
          .catch((e) => toast.error(errMsg(e)))
      }
      className="flex w-full items-center gap-2 text-left text-[12px] font-semibold text-primary"
    >
      <Paperclip className="h-3.5 w-3.5" />
      {d.name}
    </button>
  );
}

function Line({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div
      className={`flex justify-between gap-3 py-1 text-[13px] ${strong ? "border-t border-border pt-2 font-bold" : ""}`}
    >
      <span className={strong ? "text-ink" : "text-muted-foreground"}>{k}</span>
      <span className="min-w-0 text-right font-semibold text-ink [overflow-wrap:anywhere]">
        {v}
      </span>
    </div>
  );
}

function SalaryBreakdown({ s }: { s: StaffRecord }) {
  const { deductions } = salaryOf(s);
  const t = payslipTotals(defaultSalaryParts(s));
  return (
    <div>
      <Line k="Basic salary" v={inr(s.basic)} />
      {s.allowances > 0 && <Line k="Allowances" v={"+ " + inr(s.allowances)} />}
      <Line k={`Attendance · ${s.present}P / ${s.absent}A`} v={`${s.leave} leave`} />
      <Line
        k={`Deductions (${s.absent} day LOP)`}
        v={"− " + inr(deductions + s.leaveDeduction + s.otherDeduction)}
      />
      <Line k="Advance" v={"− " + inr(s.advance)} />
      <Line k="Bonus" v={"+ " + inr(s.bonus)} />
      <Line k="Net salary" v={inr(t.net)} strong />
    </div>
  );
}

function SalaryCard({
  s,
  onPay,
  onSlip,
  onHistory,
}: {
  s: StaffRecord;
  onPay: () => void;
  onSlip: () => void;
  onHistory: () => void;
}) {
  return (
    <Card className="p-3">
      <div className="flex items-center gap-3">
        <StaffPhoto s={s} size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-bold text-ink">{s.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {s.id} · {s.role}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${s.paid ? "bg-income-soft text-income" : "bg-pending-soft text-pending"}`}
        >
          {s.paid ? "Paid" : "Pending"}
        </span>
      </div>
      <SalaryBreakdown s={s} />
      {!s.paid && (
        <PrimaryButton className="mt-2 w-full" onClick={onPay}>
          Record Salary Payment
        </PrimaryButton>
      )}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          onClick={onSlip}
          className="h-11 rounded-[12px] bg-primary-soft text-[12px] font-bold text-primary"
        >
          Generate Payslip
        </button>
        <button
          onClick={onHistory}
          className="h-11 rounded-[12px] border border-border text-[12px] font-bold text-ink"
        >
          Payslip History
        </button>
      </div>
    </Card>
  );
}

function SalaryPayment({
  s,
  onClose,
  onSave,
}: {
  s: StaffRecord;
  onClose: () => void;
  onSave: (s: StaffRecord) => void;
}) {
  const [advance, setAdvance] = useState(String(s.advance));
  const [bonus, setBonus] = useState(String(s.bonus));
  const [date, setDate] = useState(todayIso());
  const [method, setMethod] = useState("Bank transfer");
  const draft = { ...s, advance: Number(advance) || 0, bonus: Number(bonus) || 0 };
  return (
    <Sheet title={`Salary · ${s.name}`} onClose={onClose}>
      <div className="grid grid-cols-2 gap-2">
        <Field t="Advance (₹)">
          <input
            className={inputCls}
            inputMode="numeric"
            value={advance}
            onChange={(e) => setAdvance(e.target.value.replace(/\D/g, ""))}
          />
        </Field>
        <Field t="Bonus (₹)">
          <input
            className={inputCls}
            inputMode="numeric"
            value={bonus}
            onChange={(e) => setBonus(e.target.value.replace(/\D/g, ""))}
          />
        </Field>
        <Field t="Payment date">
          <input
            className={inputCls}
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field t="Method">
          <select className={inputCls} value={method} onChange={(e) => setMethod(e.target.value)}>
            {paymentMethods.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Field>
      </div>
      <SalaryBreakdown s={draft} />
      <PrimaryButton
        className="w-full"
        onClick={() => onSave({ ...draft, paid: true, paymentDate: date, paymentMethod: method })}
      >
        Save Payment · {inr(payslipTotals(defaultSalaryParts(draft)).net)}
      </PrimaryButton>
    </Sheet>
  );
}

const num = (v: string) => (v === "" ? 0 : Number(v));
function EditStaff({
  s,
  isNew,
  onClose,
  onDelete,
  onSave,
}: {
  s: StaffRecord;
  isNew?: boolean;
  onClose: () => void;
  onDelete: () => void;
  onSave: (s: StaffRecord) => Promise<void>;
}) {
  const [f, setF] = useState<StaffRecord>(s);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof StaffRecord>(k: K, v: StaffRecord[K]) =>
    setF((p) => ({ ...p, [k]: v }));
  const txt = (k: keyof StaffRecord, label: string, type = "text") => (
    <Field t={label}>
      <input
        className={inputCls}
        type={type}
        value={String(f[k] ?? "")}
        onChange={(e) => set(k, e.target.value as never)}
      />
    </Field>
  );
  const money = (
    k: "basic" | "allowances" | "bonus" | "advance" | "leaveDeduction" | "otherDeduction",
    label: string,
  ) => (
    <Field t={label}>
      <input
        className={inputCls}
        inputMode="numeric"
        value={String(f[k])}
        onChange={(e) => set(k, num(e.target.value.replace(/\D/g, "").slice(0, 9)))}
      />
    </Field>
  );
  const upload = async (file: File | undefined, kind: "photo" | "doc") => {
    if (!file) return;
    if (kind === "photo" && !file.type.startsWith("image/"))
      return setError("Profile photo must be an image.");
    setBusy(true);
    setError("");
    try {
      const path = await uploadStaffFile(file, kind === "photo");
      if (kind === "photo") set("photoPath", path);
      else set("documents", [...f.documents, { name: file.name, path }]);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  const submit = async () => {
    if (f.name.trim().length < 2) return setError("Staff name is required.");
    if (!f.employeeId.trim()) return setError("Employee ID is required.");
    if (!f.role.trim()) return setError("Designation is required.");
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email))
      return setError("Enter a valid email address.");
    if (f.phone.replace(/\D/g, "").length < 10) return setError("Enter a valid phone number.");
    if (!f.joined) return setError("Date of joining is required.");
    if (f.ifsc && !/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(f.ifsc))
      return setError("IFSC must look like ABCD0123456.");
    setBusy(true);
    setError("");
    try {
      await onSave({ ...f, name: f.name.trim(), ifsc: f.ifsc.toUpperCase() });
    } catch (e) {
      setError(errMsg(e));
      setBusy(false);
    }
  };
  return (
    <Sheet title={isNew ? "Add Staff" : `Edit · ${s.name}`} onClose={onClose}>
      <div className="flex items-center gap-3">
        <StaffPhoto s={f} size={56} />
        <label className="h-11 cursor-pointer rounded-[12px] border border-border px-3 text-[12px] font-bold leading-[44px] text-primary">
          {f.photoPath ? "Replace photo" : "Upload photo"}
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.gif,.webp"
            className="sr-only"
            onChange={(e) => upload(e.target.files?.[0], "photo")}
          />
        </label>
      </div>
      {txt("name", "Staff name")}
      {txt("employeeId", "Employee ID")}
      <div className="grid grid-cols-2 gap-2">
        {txt("email", "Email address", "email")}
        {txt("phone", "Phone number", "tel")}
        {txt("dob", "Date of birth", "date")}
        <Field t="Gender">
          <select
            className={inputCls}
            value={f.gender}
            onChange={(e) => set("gender", e.target.value)}
          >
            <option value="">Select</option>
            {["Female", "Male", "Other"].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </Field>
        {txt("role", "Designation")}
        {txt("department", "Department")}
        {txt("joined", "Date of joining", "date")}
        {txt("qualification", "Qualification")}
        <Field t="Status">
          <select
            className={inputCls}
            value={f.status}
            onChange={(e) => set("status", e.target.value as StaffRecord["status"])}
          >
            <option>Active</option>
            <option>Inactive</option>
          </select>
        </Field>
        {txt("emergencyContact", "Emergency contact")}
      </div>
      {txt("address", "Address")}
      <p className="pt-1 text-[12px] font-bold text-ink">Salary details</p>
      <div className="grid grid-cols-2 gap-2">
        {money("basic", "Basic salary (₹)")}
        {money("allowances", "Allowances (₹)")}
        {money("bonus", "Bonus (₹)")}
        {money("advance", "Advance (₹)")}
        {money("leaveDeduction", "Leave deduction (₹)")}
        {money("otherDeduction", "Other deductions (₹)")}
      </div>
      <p className="pt-1 text-[12px] font-bold text-ink">Bank account</p>
      <div className="grid grid-cols-2 gap-2">
        {txt("bankName", "Bank name")}
        {txt("bankAccount", "Account number")}
        {txt("ifsc", "IFSC")}
      </div>
      {txt("notes", "Notes")}
      <p className="pt-1 text-[12px] font-bold text-ink">Documents</p>
      {f.documents.map((d) => (
        <div key={d.path} className="flex items-center gap-2">
          <div className="min-w-0 flex-1 truncate">
            <DocLink d={d} />
          </div>
          <button
            className="text-[11px] font-semibold text-pending"
            onClick={() =>
              set(
                "documents",
                f.documents.filter((x) => x.path !== d.path),
              )
            }
          >
            Remove
          </button>
        </div>
      ))}
      <label className="block h-11 cursor-pointer rounded-[12px] border border-dashed border-border text-center text-[12px] font-bold leading-[44px] text-primary">
        + Add document
        <input
          type="file"
          className="sr-only"
          onChange={(e) => {
            upload(e.target.files?.[0], "doc");
            e.target.value = "";
          }}
        />
      </label>
      {error && (
        <p role="alert" className="text-[12px] font-semibold text-pending">
          {error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <PrimaryButton
          variant="ghost"
          className="border border-border"
          onClick={onClose}
          disabled={busy}
        >
          Cancel
        </PrimaryButton>
        <PrimaryButton onClick={submit} disabled={busy}>
          {busy ? "Saving…" : isNew ? "Add Staff" : "Save Changes"}
        </PrimaryButton>
      </div>
      {!isNew && (
        <PrimaryButton
          variant="ghost"
          className="w-full border border-border font-bold text-destructive"
          onClick={onDelete}
          disabled={busy}
        >
          Delete Staff
        </PrimaryButton>
      )}
    </Sheet>
  );
}

const thisMonth = () => todayIso().slice(0, 7);
function GeneratePayslip({
  staff,
  initialId,
  onClose,
}: {
  staff: StaffRecord[];
  initialId: string;
  onClose: () => void;
}) {
  const [id, setId] = useState(initialId || staff[0]?.id || "");
  const [month, setMonth] = useState(thisMonth());
  const st = staff.find((s) => s.id === id);
  const [parts, setParts] = useState<SalaryParts | null>(st ? defaultSalaryParts(st) : null);
  const [payDate, setPayDate] = useState(todayIso());
  const [mode, setMode] = useState("Bank transfer");
  const [existing, setExisting] = useState<Payslip[]>([]);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Payslip | null>(null);
  useEffect(() => {
    if (st) {
      setParts(defaultSalaryParts(st));
      setPayDate(st.paymentDate || todayIso());
      setMode(st.paymentMethod || "Bank transfer");
    }
    setSaved(null);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setSaved(null);
    if (id)
      listPayslips(id)
        .then((l) => setExisting(l.filter((p) => p.month === month)))
        .catch((e) => setError(errMsg(e)));
  }, [id, month]);
  if (!st || !parts)
    return (
      <Sheet title="Generate Payslip" onClose={onClose}>
        <p className="text-[12px] text-muted-foreground">No active staff.</p>
      </Sheet>
    );
  const t = payslipTotals(parts);
  const latest = existing[0]?.revision ?? 0;
  const field = (k: keyof SalaryParts, label: string) => (
    <Field t={label}>
      <input
        className={inputCls}
        inputMode="numeric"
        value={String(parts[k])}
        onChange={(e) =>
          setParts({ ...parts, [k]: num(e.target.value.replace(/\D/g, "").slice(0, 9)) })
        }
      />
    </Field>
  );
  const generate = async () => {
    setError("");
    if (!/^\d{4}-\d{2}$/.test(month)) return setError("Select a salary month.");
    if (t.totalDeductions > t.gross) return setError("Deductions cannot exceed gross salary.");
    const snapshot: PayslipSnapshot = {
      month,
      paymentDate: payDate,
      paymentMode: mode,
      staff: {
        id: st.id,
        employeeId: st.employeeId,
        name: st.name,
        role: st.role,
        department: st.department,
        joined: st.joined,
      },
      salary: parts,
      ...t,
    };
    setBusy(true);
    try {
      const p = await createPayslip(
        snapshot,
        latest,
        latest > 0 ? (reason.trim().length >= 3 ? reason : "Updated salary details") : "",
      );
      setSaved(p);
      setExisting([p, ...existing]);
      setReason("");
      toast.success("Payslip saved");
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet title="Generate Payslip" onClose={onClose}>
      <div className="grid grid-cols-2 gap-2">
        <Field t="Staff member">
          <select className={inputCls} value={id} onChange={(e) => setId(e.target.value)}>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field t="Salary month">
          <input
            type="month"
            className={inputCls}
            value={month}
            max={thisMonth()}
            onChange={(e) => setMonth(e.target.value)}
          />
        </Field>
      </div>
      <p className="text-[11px] text-muted-foreground">
        {st.employeeId} · {st.role} · Joined {fmtDate(st.joined)}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {field("basic", "Basic salary (₹)")}
        {field("allowances", "Allowances (₹)")}
        {field("bonus", "Bonus / Incentives (₹)")}
        {field("attendanceDeduction", "Attendance deduction (₹)")}
        {field("leaveDeduction", "Leave deduction (₹)")}
        {field("otherDeduction", "Other deductions (₹)")}
        {field("advance", "Advance salary (₹)")}
        <Field t="Payment date">
          <input
            type="date"
            className={inputCls}
            value={payDate}
            onChange={(e) => setPayDate(e.target.value)}
          />
        </Field>
        <Field t="Payment mode">
          <select className={inputCls} value={mode} onChange={(e) => setMode(e.target.value)}>
            {paymentMethods.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Field>
      </div>
      <div>
        <Line k="Gross salary" v={inr(t.gross)} />
        <Line k="Total deductions" v={"− " + inr(t.totalDeductions)} />
        <Line k="Net salary" v={inr(t.net)} strong />
      </div>
      {latest > 0 && existing[0] && !saved && (
        <div className="rounded-[12px] bg-pending-soft p-3 text-[12px] text-pending">
          <p className="font-semibold">
            A payslip for this month already exists · Net {inr(existing[0]!.snapshot.net)}.
          </p>
          <div className="mt-2">
            <SlipActions p={existing[0]!} />
          </div>
          <p className="mt-2">
            To change it, edit the amounts above and tap Update Payslip. The earlier version stays
            in history.
          </p>
          <input
            className={`${inputCls} mt-2`}
            placeholder="Note (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="text-[12px] font-semibold text-pending">
          {error}
        </p>
      )}
      {saved ? (
        <SlipActions p={saved} />
      ) : (
        <PrimaryButton className="w-full" disabled={busy} onClick={generate}>
          {busy ? "Saving…" : latest > 0 ? "Update Payslip" : "Generate Payslip"}
        </PrimaryButton>
      )}
    </Sheet>
  );
}

function SlipActions({ p }: { p: Payslip }) {
  const run = (f: () => Promise<void>) => f().catch((e) => toast.error(errMsg(e)));
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      <button
        onClick={() => run(() => viewPayslip(p.snapshot, p.revision))}
        className="h-11 rounded-[12px] border border-border text-[12px] font-bold text-primary"
      >
        <FileText className="mr-1 inline h-4 w-4" />
        View Payslip
      </button>
      <button
        onClick={() => run(() => downloadPayslip(p.snapshot, p.revision))}
        className="h-11 rounded-[12px] bg-primary text-[12px] font-bold text-primary-foreground"
      >
        <Download className="mr-1 inline h-4 w-4" />
        Download PDF
      </button>
      <button
        onClick={() => run(() => printPayslip(p.snapshot, p.revision))}
        className="h-11 rounded-[12px] border border-border text-[12px] font-bold text-ink"
      >
        <Printer className="mr-1 inline h-4 w-4" />
        Print Payslip
      </button>
    </div>
  );
}

function PayslipHistory({ s, onClose }: { s: StaffRecord; onClose: () => void }) {
  const [list, setList] = useState<Payslip[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    listPayslips(s.id)
      .then(setList)
      .catch((e) => setError(errMsg(e)));
  }, [s.id]);
  return (
    <Sheet title={`Payslips · ${s.name}`} onClose={onClose}>
      {error && <p className="text-[12px] text-pending">{error}</p>}
      {list && list.length === 0 && (
        <p className="text-[12px] text-muted-foreground">No payslips generated yet.</p>
      )}
      {list?.map((p) => (
        <Card key={p.id} className="space-y-2 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-bold text-ink">
              {new Date(`${p.month}-01T00:00:00`).toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric",
              })}
            </p>
            <span className="text-[13px] font-bold text-ink">{inr(p.snapshot.net)}</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Gross {inr(p.snapshot.gross)} · Deductions {inr(p.snapshot.totalDeductions)} ·{" "}
            {p.revision > 1
              ? `Updated (v${p.revision})${p.correction_reason ? ` · ${p.correction_reason}` : ""}`
              : "Original"}{" "}
            · Generated {fmtDate(p.created_at.slice(0, 10))}
          </p>
          <SlipActions p={p} />
        </Card>
      ))}
    </Sheet>
  );
}

function StaffAttendance({
  staff,
  onDirtyChange,
  onSavingChange,
}: {
  staff: StaffRecord[];
  onDirtyChange: (dirty: boolean) => void;
  onSavingChange: (saving: boolean) => void;
}) {
  const [date, setDate] = useState(todayIso());
  const [marks, setMarks] = useState<Record<string, StaffStatus>>({});
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [pendingDate, setPendingDate] = useState<string | null>(null);

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  useEffect(() => onSavingChange(saving), [saving, onSavingChange]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    setError("");
    loadStaffAttendance(date)
      .then((previous) => {
        if (!active) return;
        setMarks(Object.fromEntries(staff.map((s) => [s.id, previous[s.id] ?? "Present"])));
        setDirty(false);
      })
      .catch((cause) => {
        if (active) setLoadError(errMsg(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [date, staff, retry]);

  const save = async () => {
    if (savingRef.current || loading || loadError || staff.length === 0) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      await saveStaffAttendance(date, marks);
      setSaved(true);
      setDirty(false);
    } catch (cause) {
      setError(errMsg(cause));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  return (
    <>
      {loadError && (
        <p role="alert" className="text-sm text-pending">
          {loadError}{" "}
          <button type="button" onClick={() => setRetry((n) => n + 1)}>
            Retry
          </button>
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-pending">
          {error}
        </p>
      )}
      {dirty && (
        <p role="status" className="text-sm text-pending">
          Unsaved staff attendance changes
        </p>
      )}
      <p className="text-[12px] text-muted-foreground">
        Staff attendance is saved separately; profile totals and salary deductions are not updated
        automatically.
      </p>
      <div className="flex gap-2">
        <input
          type="date"
          className={inputCls}
          value={date}
          disabled={loading || saving}
          onChange={(e) => {
            if (!e.target.value) return;
            if (dirty) setPendingDate(e.target.value);
            else {
              setDate(e.target.value);
              setSaved(false);
            }
          }}
          aria-label="Date"
        />
        <button
          onClick={() => {
            setMarks(Object.fromEntries(staff.map((s) => [s.id, "Present"])));
            setSaved(false);
            setDirty(true);
          }}
          disabled={loading || saving || !!loadError}
          className="h-11 shrink-0 rounded-[12px] bg-income-soft px-3 text-[12px] font-bold text-income"
        >
          All Present
        </button>
      </div>
      {loading && <p className="text-sm text-muted-foreground">Loading staff attendance…</p>}
      <div className="record-grid gap-2.5">
        {staff.map((s) => (
          <Card key={s.id} className="p-3">
            <div className="mb-2 flex items-center gap-3">
              <Avatar name={s.name} size={32} />
              <p className="min-w-0 flex-1 truncate text-[13px] font-bold text-ink">{s.name}</p>
              <span className="text-[11px] text-muted-foreground">{s.role}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {staffStatuses.map((st) => (
                <button
                  key={st}
                  aria-pressed={marks[s.id] === st}
                  disabled={loading || saving || !!loadError}
                  onClick={() => {
                    setMarks((current) => ({ ...current, [s.id]: st }));
                    setSaved(false);
                    setDirty(true);
                  }}
                  className={`h-11 rounded-[10px] text-[11.5px] font-bold ${marks[s.id] === st ? markCls[st] : "bg-muted text-muted-foreground"}`}
                >
                  {st}
                </button>
              ))}
            </div>
          </Card>
        ))}
      </div>
      <PrimaryButton
        className="w-full"
        disabled={loading || saving || !!loadError || !staff.length}
        onClick={() => void save()}
      >
        {saving ? "Saving…" : saved ? "✓ Staff attendance saved" : "Save Staff Attendance"}
      </PrimaryButton>
      <ConfirmDialog
        open={pendingDate !== null}
        title="Discard unsaved attendance?"
        description="Changing the date will discard unsaved staff attendance changes."
        confirmLabel="Discard"
        destructive
        onCancel={() => setPendingDate(null)}
        onConfirm={() => {
          if (pendingDate) setDate(pendingDate);
          setPendingDate(null);
          setSaved(false);
        }}
      />
    </>
  );
}

function LeaveTracking({ staff }: { staff: StaffRecord[] }) {
  const [leaves, setLeaves] = useState(() =>
    staff.flatMap((s) => s.leaves.map((l, i) => ({ ...l, id: `${s.id}-${i}`, name: s.name }))),
  );
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({
    name: staff[0]?.name ?? "",
    type: "Casual leave",
    from: todayIso(),
    to: todayIso(),
    reason: "",
  });
  return (
    <>
      <PrimaryButton className="w-full" onClick={() => setAdding(true)}>
        + Add Leave
      </PrimaryButton>
      <div className="record-grid gap-2.5">
        {leaves.map((l) => (
          <Card key={l.id} className="p-3">
            <div className="flex items-center gap-2">
              <p className="min-w-0 flex-1 truncate text-[13px] font-bold text-ink">{l.name}</p>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${l.status === "Approved" ? "bg-income-soft text-income" : "bg-expense-soft text-expense"}`}
              >
                {l.status}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {l.type} · {fmtDate(l.from)}
              {l.to !== l.from ? ` – ${fmtDate(l.to)}` : ""}
              {l.reason ? ` · ${l.reason}` : ""}
            </p>
            {l.status === "Pending" && (
              <button
                onClick={() =>
                  setLeaves(leaves.map((x) => (x.id === l.id ? { ...x, status: "Approved" } : x)))
                }
                className="mt-2 h-11 w-full rounded-[12px] bg-income-soft text-[12px] font-bold text-income"
              >
                Approve
              </button>
            )}
          </Card>
        ))}
      </div>
      {adding && (
        <Sheet title="Add Leave" onClose={() => setAdding(false)}>
          <Field t="Staff">
            <select
              className={inputCls}
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
            >
              {staff.map((s) => (
                <option key={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>
          <Field t="Type">
            <div className="flex flex-wrap gap-1.5">
              {["Casual leave", "Sick leave", "Unpaid leave"].map((t) => (
                <Chip key={t} active={f.type === t} onClick={() => setF({ ...f, type: t })}>
                  {t}
                </Chip>
              ))}
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field t="From">
              <input
                type="date"
                className={inputCls}
                value={f.from}
                onChange={(e) => setF({ ...f, from: e.target.value })}
              />
            </Field>
            <Field t="To">
              <input
                type="date"
                className={inputCls}
                value={f.to}
                onChange={(e) => setF({ ...f, to: e.target.value })}
              />
            </Field>
          </div>
          <Field t="Reason">
            <input
              className={inputCls}
              value={f.reason}
              onChange={(e) => setF({ ...f, reason: e.target.value })}
            />
          </Field>
          <PrimaryButton
            className="w-full"
            onClick={() => {
              setLeaves([{ ...f, id: `L${Date.now()}`, status: "Pending" }, ...leaves]);
              setAdding(false);
            }}
          >
            Save Leave
          </PrimaryButton>
        </Sheet>
      )}
    </>
  );
}
