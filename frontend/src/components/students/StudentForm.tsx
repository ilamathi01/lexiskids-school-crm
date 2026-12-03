import { useEffect, useRef, useState } from "react";
import { classes, type Student, type ClassName } from "@/data/students";
import { Field, inputCls, PrimaryButton, Sheet } from "@/components/shell/ui";
import { loadParents, type Parent } from "@/lib/parent-store";

function inputDate(value: string) {
  return /^\d{2}\/\d{2}\/\d{4}$/.test(value)
    ? value.split("/").reverse().join("-")
    : /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? value
      : "";
}
function savedDate(value: string) {
  return value ? value.split("-").reverse().join("/") : "—";
}
export function StudentForm({
  student,
  onClose,
  onSave,
}: {
  student?: Student;
  onClose: () => void;
  onSave: (student: Student) => Promise<void>;
}) {
  const [form, setForm] = useState<Student>(
    student ?? {
      id: `S-${crypto.randomUUID()}`,
      name: "",
      className: classes[0],
      dob: "",
      joined: new Date().toLocaleDateString("en-GB"),
      parent: "",
      phone: "",
      whatsapp: "",
      emergency: "",
      status: "Active",
      documents: [],
      activities: [],
      daycare: false,
    },
  );
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [parents, setParents] = useState<Parent[]>([]);
  const [parentsLoading, setParentsLoading] = useState(true);
  const [parentsError, setParentsError] = useState("");
  useEffect(() => {
    let active = true;
    loadParents()
      .then((loadedParents) => {
        if (active) setParents(loadedParents);
      })
      .catch(() => {
        if (active) setParentsError("Could not load parents from the server. Refresh to retry.");
      })
      .finally(() => {
        if (active) setParentsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const selectParent = (parent: Parent | undefined) => {
    setForm((current) => ({
      ...current,
      parentId: parent?.id,
      parent: parent?.name ?? "",
      phone: parent?.phone ?? "",
      whatsapp: parent?.whatsappNumber ?? "",
      email: parent?.email ?? "",
      address: parent?.address ?? "",
    }));
    setFieldErrors((current) => ({ ...current, parentId: "" }));
  };
  type TextKey =
    | "name"
    | "parent"
    | "phone"
    | "whatsapp"
    | "email"
    | "address"
    | "emergency"
    | "gender"
    | "admissionNumber"
    | "guardianRelationship"
    | "notes";
  const updateText = (key: TextKey, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: "" }));
  };
  const text = (key: TextKey, label: string, type = "text") => (
    <Field key={key} t={label} error={fieldErrors[key] ?? ""} errorId={`student-${key}-error`}>
      <input
        className={inputCls}
        type={type}
        id={`student-${key}`}
        maxLength={
          key === "name"
            ? 100
            : key === "parent"
              ? 150
              : key === "notes"
                ? 4000
                : ["gender", "admissionNumber", "guardianRelationship"].includes(key)
                  ? 255
                  : undefined
        }
        value={form[key] ?? ""}
        onChange={(e) => updateText(key, e.target.value)}
        readOnly={
          Boolean(form.parentId) &&
          ["parent", "phone", "whatsapp", "email", "address"].includes(key)
        }
        aria-required={key === "name" || key === "parent"}
        aria-invalid={Boolean(fieldErrors[key])}
        aria-describedby={fieldErrors[key] ? `student-${key}-error` : undefined}
      />
    </Field>
  );
  return (
    <Sheet
      title={student ? "Edit Student" : "Add Student"}
      onClose={() => {
        if (!saving.current) onClose();
      }}
    >
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (saving.current) return;
          const errors: Record<string, string> = {};
          if (!form.name.trim()) errors["name"] = "Enter the student's name.";
          if (!form.parent.trim()) errors["parent"] = "Enter the parent name.";
          if (student && !form.parentId) errors["parentId"] = "Select an existing parent.";
          for (const [key, label] of [
            ["phone", "Phone"],
            ["whatsapp", "WhatsApp"],
            ["emergency", "Emergency contact"],
          ] as const) {
            const value = form[key].trim();
            if (value && (!form.parentId || key === "emergency")) {
              const digits = value.replace(/\D/g, "");
              if (digits.length < 10 || digits.length > 15) {
                errors[key] = `Enter a valid ${label.toLowerCase()} number with 10 to 15 digits.`;
              }
            }
          }
          const email = (form.email ?? "").trim();
          if (!form.parentId && email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            errors["email"] = "Enter a valid email address.";
          }
          setFieldErrors(errors);
          if (Object.keys(errors).length) return;
          saving.current = true;
          setBusy(true);
          setError("");
          try {
            await onSave({ ...form, name: form.name.trim() });
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not save student.");
          } finally {
            saving.current = false;
            setBusy(false);
          }
        }}
      >
        {text("name", "Student name")}
        <Field t="Student ID">
          <input className={inputCls} value={form.id} readOnly />
        </Field>
        <Field t="Class">
          <select
            className={inputCls}
            value={form.className}
            onChange={(e) => setForm({ ...form, className: e.target.value as ClassName })}
          >
            {classes.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        {(
          [
            ["dob", "Date of birth"],
            ["joined", "Joining date"],
          ] as const
        ).map(([key, label]) => (
          <Field key={key} t={label}>
            <input
              type="date"
              className={inputCls}
              value={inputDate(form[key])}
              onChange={(e) => setForm({ ...form, [key]: savedDate(e.target.value) })}
            />
          </Field>
        ))}
        {text("gender", "Gender")}
        {text("admissionNumber", "Admission number")}
        <Field
          t={student ? "Existing parent" : "Existing parent (optional)"}
          error={parentsError || fieldErrors["parentId"] || ""}
          errorId="student-parentId-error"
        >
          <select
            className={inputCls}
            id="student-parentId"
            value={form.parentId ? String(form.parentId) : ""}
            disabled={parentsLoading || Boolean(parentsError)}
            aria-invalid={Boolean(parentsError || fieldErrors["parentId"])}
            aria-describedby={
              parentsError || fieldErrors["parentId"] ? "student-parentId-error" : undefined
            }
            onChange={(e) => {
              const parent = parents.find((candidate) => String(candidate.id) === e.target.value);
              selectParent(parent);
            }}
          >
            <option value="">
              {parentsLoading
                ? "Loading parents…"
                : student
                  ? "Select an existing parent"
                  : "Enter parent details below"}
            </option>
            {parents.map((parent) => (
              <option key={parent.id} value={parent.id}>
                {parent.name} · {parent.phone}
              </option>
            ))}
          </select>
        </Field>
        {form.parentId && (
          <p className="text-[13px] text-muted-foreground">
            Existing parent details are read-only to protect shared records.
          </p>
        )}
        {text("parent", "Parent name")}
        {text("guardianRelationship", "Guardian relationship")}
        {text("phone", "Phone", "tel")}
        {text("whatsapp", "WhatsApp", "tel")}
        {text("email", "Email", "email")}
        {text("emergency", "Emergency contact")}
        {text("address", "Address")}
        <Field t="Status">
          <select
            className={inputCls}
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as Student["status"] })}
          >
            <option>Active</option>
            <option>Left</option>
          </select>
        </Field>
        <Field t="Activities enrolled">
          <input
            className={inputCls}
            value={form.activities.join(", ")}
            onChange={(e) =>
              setForm({
                ...form,
                activities: e.target.value
                  .split(",")
                  .map((v) => v.trim())
                  .filter(Boolean),
              })
            }
          />
        </Field>
        <label className="flex items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            checked={form.daycare}
            onChange={(e) => setForm({ ...form, daycare: e.target.checked })}
          />
          Daycare
        </label>
        {text("notes", "Notes")}
        {error && (
          <p role="alert" className="text-[13px] text-expense">
            {error}
          </p>
        )}
        <PrimaryButton type="submit" disabled={busy} className="w-full disabled:opacity-50">
          {busy ? "Saving…" : "Save Student"}
        </PrimaryButton>
      </form>
    </Sheet>
  );
}
