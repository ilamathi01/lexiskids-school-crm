import { useState } from "react";
import { Phone } from "lucide-react";
import { Avatar, Card, Chip, Field, PageHeader, PrimaryButton, Sheet, inputCls } from "@/components/shell/ui";
import { initialStaff, salaryOf, staffStatuses, type Staff } from "@/data/staff";
import { inr, paymentMethods } from "@/data/fees";
import { fmtDate, todayIso } from "@/data/enquiries";

type StaffStatus = (typeof staffStatuses)[number];
const markCls: Record<StaffStatus, string> = {
  Present: "bg-income text-primary-foreground", Absent: "bg-pending text-primary-foreground",
  Leave: "bg-expense text-primary-foreground", Late: "bg-activity text-primary-foreground",
};
const tabs = ["Profiles", "Attendance", "Leave", "Salary"] as const;

export function StaffModule() {
  const [staff, setStaff] = useState(initialStaff);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Profiles");
  const [openId, setOpenId] = useState<string | null>(null);
  const [paying, setPaying] = useState<Staff | null>(null);
  const update = (s: Staff) => setStaff(staff.map((x) => (x.id === s.id ? s : x)));
  const open = staff.find((s) => s.id === openId);

  return (
    <>
      <PageHeader title="Staff" />
      <div className="space-y-3 px-4 pt-3">
        <div className="grid grid-cols-4 rounded-[12px] bg-muted p-1">
          {tabs.map((t) => <button key={t} onClick={() => setTab(t)} className={`h-10 rounded-[10px] text-[12px] font-bold ${tab === t ? "bg-card text-primary shadow-card" : "text-muted-foreground"}`}>{t}</button>)}
        </div>
        {tab === "Profiles" && (
          <div className="grid gap-2.5 md:grid-cols-2">
            {staff.map((s) => (
              <button key={s.id} onClick={() => setOpenId(s.id)} className="text-left">
                <Card className="flex items-center gap-3 p-3">
                  <Avatar name={s.name} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><p className="truncate text-[13px] font-bold text-ink">{s.name}</p>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${s.status === "Active" ? "bg-income-soft text-income" : "bg-muted text-muted-foreground"}`}>{s.status}</span></div>
                    <p className="truncate text-[11px] text-muted-foreground">{s.role} · Joined {fmtDate(s.joined)}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{s.phone} · {inr(s.basic)}/mo</p>
                  </div>
                </Card>
              </button>
            ))}
          </div>
        )}
        {tab === "Attendance" && <StaffAttendance staff={staff.filter((s) => s.status === "Active")} />}
        {tab === "Leave" && <LeaveTracking staff={staff} />}
        {tab === "Salary" && (
          <div className="grid gap-2.5 md:grid-cols-2">
            {staff.filter((s) => s.status === "Active").map((s) => <SalaryCard key={s.id} s={s} onPay={() => setPaying(s)} />)}
          </div>
        )}
      </div>

      {open && (
        <Sheet title={open.name} onClose={() => setOpenId(null)}>
          <div className="flex items-center gap-3">
            <Avatar name={open.name} size={56} />
            <div className="min-w-0 flex-1"><p className="text-[13px] font-bold text-ink">{open.role}</p><p className="text-[11px] text-muted-foreground">Joined {fmtDate(open.joined)} · {open.status}</p></div>
            <a href={`tel:${open.phone.replace(/\s/g, "")}`} aria-label="Call" className="grid h-11 w-11 place-items-center rounded-full bg-primary-soft text-primary"><Phone className="h-4 w-4" /></a>
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {([["Present", open.present, "bg-income-soft text-income"], ["Absent", open.absent, "bg-pending-soft text-pending"], ["Leave", open.leave, "bg-expense-soft text-expense"], ["Late", open.late, "bg-activity-soft text-activity"]] as const).map(([l, n, c]) => (
              <div key={l} className={`rounded-[12px] py-2 ${c}`}><p className="text-[15px] font-bold">{n}</p><p className="text-[10px] font-semibold">{l}</p></div>
            ))}
          </div>
          <p className="text-[12px] font-bold text-ink">Salary · this month</p>
          <SalaryBreakdown s={open} />
          {!open.paid && <PrimaryButton className="w-full" onClick={() => { setPaying(open); setOpenId(null); }}>Record Salary Payment</PrimaryButton>}
        </Sheet>
      )}
      {paying && <SalaryPayment s={paying} onClose={() => setPaying(null)} onSave={(s) => { update(s); setPaying(null); }} />}
    </>
  );
}

function Line({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return <div className={`flex justify-between py-1 text-[13px] ${strong ? "border-t border-border pt-2 font-bold" : ""}`}><span className={strong ? "text-ink" : "text-muted-foreground"}>{k}</span><span className="font-semibold text-ink">{v}</span></div>;
}

function SalaryBreakdown({ s }: { s: Staff }) {
  const { deductions, net } = salaryOf(s);
  return (
    <div>
      <Line k="Basic salary" v={inr(s.basic)} />
      <Line k={`Attendance · ${s.present}P / ${s.absent}A`} v={`${s.leave} leave`} />
      <Line k={`Deductions (${s.absent} day LOP)`} v={"− " + inr(deductions)} />
      <Line k="Advance" v={"− " + inr(s.advance)} />
      <Line k="Bonus" v={"+ " + inr(s.bonus)} />
      <Line k="Net salary" v={inr(net)} strong />
    </div>
  );
}

function SalaryCard({ s, onPay }: { s: Staff; onPay: () => void }) {
  return (
    <Card className="p-3">
      <div className="flex items-center gap-3">
        <Avatar name={s.name} size={36} />
        <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-bold text-ink">{s.name}</p><p className="truncate text-[11px] text-muted-foreground">{s.role}</p></div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${s.paid ? "bg-income-soft text-income" : "bg-pending-soft text-pending"}`}>{s.paid ? "Paid" : "Pending"}</span>
      </div>
      <SalaryBreakdown s={s} />
      {!s.paid && <PrimaryButton className="mt-2 w-full" onClick={onPay}>Record Salary Payment</PrimaryButton>}
    </Card>
  );
}

function SalaryPayment({ s, onClose, onSave }: { s: Staff; onClose: () => void; onSave: (s: Staff) => void }) {
  const [advance, setAdvance] = useState(String(s.advance));
  const [bonus, setBonus] = useState(String(s.bonus));
  const [date, setDate] = useState(todayIso());
  const [method, setMethod] = useState("Bank transfer");
  const draft = { ...s, advance: Number(advance) || 0, bonus: Number(bonus) || 0 };
  return (
    <Sheet title={`Salary · ${s.name}`} onClose={onClose}>
      <div className="grid grid-cols-2 gap-2">
        <Field t="Advance (₹)"><input className={inputCls} inputMode="numeric" value={advance} onChange={(e) => setAdvance(e.target.value.replace(/\D/g, ""))} /></Field>
        <Field t="Bonus (₹)"><input className={inputCls} inputMode="numeric" value={bonus} onChange={(e) => setBonus(e.target.value.replace(/\D/g, ""))} /></Field>
        <Field t="Payment date"><input className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field t="Method"><select className={inputCls} value={method} onChange={(e) => setMethod(e.target.value)}>{paymentMethods.map((m) => <option key={m}>{m}</option>)}</select></Field>
      </div>
      <SalaryBreakdown s={draft} />
      <PrimaryButton className="w-full" onClick={() => onSave({ ...draft, paid: true })}>Save Payment · {inr(salaryOf(draft).net)}</PrimaryButton>
    </Sheet>
  );
}

function StaffAttendance({ staff }: { staff: Staff[] }) {
  const [date, setDate] = useState(todayIso());
  const [marks, setMarks] = useState<Record<string, StaffStatus>>(() => Object.fromEntries(staff.map((s) => [s.id, "Present"])));
  const [saved, setSaved] = useState(false);
  return (
    <>
      <div className="flex gap-2">
        <input type="date" className={inputCls} value={date} onChange={(e) => { setDate(e.target.value); setSaved(false); }} aria-label="Date" />
        <button onClick={() => { setMarks(Object.fromEntries(staff.map((s) => [s.id, "Present"]))); setSaved(false); }} className="h-11 shrink-0 rounded-[12px] bg-income-soft px-3 text-[12px] font-bold text-income">All Present</button>
      </div>
      <div className="grid gap-2.5 md:grid-cols-2">
        {staff.map((s) => (
          <Card key={s.id} className="p-3">
            <div className="mb-2 flex items-center gap-3"><Avatar name={s.name} size={32} /><p className="min-w-0 flex-1 truncate text-[13px] font-bold text-ink">{s.name}</p><span className="text-[11px] text-muted-foreground">{s.role}</span></div>
            <div className="grid grid-cols-4 gap-1.5">
              {staffStatuses.map((st) => (
                <button key={st} aria-pressed={marks[s.id] === st} onClick={() => { setMarks({ ...marks, [s.id]: st }); setSaved(false); }}
                  className={`h-11 rounded-[10px] text-[11.5px] font-bold ${marks[s.id] === st ? markCls[st] : "bg-muted text-muted-foreground"}`}>{st}</button>
              ))}
            </div>
          </Card>
        ))}
      </div>
      <PrimaryButton className="w-full" onClick={() => setSaved(true)}>{saved ? "✓ Staff attendance saved" : "Save Staff Attendance"}</PrimaryButton>
    </>
  );
}

function LeaveTracking({ staff }: { staff: Staff[] }) {
  const [leaves, setLeaves] = useState(() => staff.flatMap((s) => s.leaves.map((l, i) => ({ ...l, id: `${s.id}-${i}`, name: s.name }))));
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ name: staff[0]?.name ?? "", type: "Casual leave", from: todayIso(), to: todayIso(), reason: "" });
  return (
    <>
      <PrimaryButton className="w-full" onClick={() => setAdding(true)}>+ Add Leave</PrimaryButton>
      <div className="grid gap-2.5 md:grid-cols-2">
        {leaves.map((l) => (
          <Card key={l.id} className="p-3">
            <div className="flex items-center gap-2"><p className="min-w-0 flex-1 truncate text-[13px] font-bold text-ink">{l.name}</p>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${l.status === "Approved" ? "bg-income-soft text-income" : "bg-expense-soft text-expense"}`}>{l.status}</span></div>
            <p className="text-[11px] text-muted-foreground">{l.type} · {fmtDate(l.from)}{l.to !== l.from ? ` – ${fmtDate(l.to)}` : ""}{l.reason ? ` · ${l.reason}` : ""}</p>
            {l.status === "Pending" && <button onClick={() => setLeaves(leaves.map((x) => x.id === l.id ? { ...x, status: "Approved" } : x))} className="mt-2 h-11 w-full rounded-[12px] bg-income-soft text-[12px] font-bold text-income">Approve</button>}
          </Card>
        ))}
      </div>
      {adding && (
        <Sheet title="Add Leave" onClose={() => setAdding(false)}>
          <Field t="Staff"><select className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })}>{staff.map((s) => <option key={s.id}>{s.name}</option>)}</select></Field>
          <Field t="Type"><div className="flex flex-wrap gap-1.5">{["Casual leave", "Sick leave", "Unpaid leave"].map((t) => <Chip key={t} active={f.type === t} onClick={() => setF({ ...f, type: t })}>{t}</Chip>)}</div></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field t="From"><input type="date" className={inputCls} value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field>
            <Field t="To"><input type="date" className={inputCls} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field>
          </div>
          <Field t="Reason"><input className={inputCls} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
          <PrimaryButton className="w-full" onClick={() => { setLeaves([{ ...f, id: `L${Date.now()}`, status: "Pending" }, ...leaves]); setAdding(false); }}>Save Leave</PrimaryButton>
        </Sheet>
      )}
    </>
  );
}
