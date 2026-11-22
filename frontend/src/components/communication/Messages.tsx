
import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Card, Field, inputCls } from "@/components/shell/ui";
import {
  buildMessage,
  templates,
  todayIso,
} from "@/data/enquiries";

export type Recipient = {
  id: string;
  parent: string;
  child: string;
  whatsapp?: string;
  phone?: string;
};

type MessagesProps = {
  list: Recipient[];
};

export function Messages({ list }: MessagesProps) {
  const [template, setTemplate] = useState<string>(templates[0]);
  const [recipientId, setRecipientId] = useState<string>(
    list[0]?.id ?? "",
  );
  const [date, setDate] = useState(todayIso());
  const [extra, setExtra] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  const recipient = useMemo(
    () => list.find((item) => item.id === recipientId),
    [list, recipientId],
  );

  const message = buildMessage(template, {
    parent: recipient?.parent ?? "",
    child: recipient?.child ?? "",
    date,
    extra,
  });

  const phoneNumber = (recipient?.whatsapp || recipient?.phone || "")
    .replace(/\D/g, "");

  async function copyMessage() {
    setCopyError("");

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is unavailable in this browser.");
      }

      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch (error) {
      setCopied(false);
      setCopyError(
        error instanceof Error
          ? error.message
          : "Unable to copy the message.",
      );
    }
  }

  return (
    <Card className="space-y-3 p-3">
      <Field t="Message template">
        <select
          className={inputCls}
          value={template}
          onChange={(event) => {
            setTemplate(event.target.value);
            setCopied(false);
          }}
        >
          {templates.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Field t="Parent / child">
          <select
            className={inputCls}
            value={recipientId}
            disabled={list.length === 0}
            onChange={(event) => {
              setRecipientId(event.target.value);
              setCopied(false);
            }}
          >
            {list.length === 0 ? (
              <option value="">No recipients available</option>
            ) : (
              list.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.parent} · {item.child}
                </option>
              ))
            )}
          </select>
        </Field>

        <Field t="Date">
          <input
            className={inputCls}
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setCopied(false);
            }}
          />
        </Field>
      </div>

      <Field t="Extra details">
        <input
          className={inputCls}
          value={extra}
          onChange={(event) => {
            setExtra(event.target.value);
            setCopied(false);
          }}
          placeholder="Time, amount, event or announcement"
        />
      </Field>

      <Field t="Message preview">
        <textarea
          readOnly
          value={message}
          rows={6}
          className="w-full rounded-[12px] border border-border bg-muted p-3 text-[13px] text-ink"
        />
      </Field>

      {copyError && (
        <p role="alert" className="text-sm text-destructive">
          {copyError}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={!recipient}
          onClick={() => void copyMessage()}
          className="flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
        >
          {copied ? (
            <Check className="h-4 w-4" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
          {copied ? "Copied" : "Copy message"}
        </button>

        <a
          href={
            phoneNumber
              ? `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`
              : undefined
          }
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={!phoneNumber}
          onClick={(event) => {
            if (!phoneNumber) event.preventDefault();
          }}
          className={`flex h-11 items-center justify-center rounded-xl bg-income-soft text-sm font-bold text-income ${
            !phoneNumber ? "pointer-events-none opacity-50" : ""
          }`}
        >
          Open WhatsApp
        </a>
      </div>
    </Card>
  );
}
