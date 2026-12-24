"use client";

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, XIcon } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { isEmail } from "@/lib/profile/format";

export function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);
}

function Label({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="text-small font-semibold">
      {children}
    </label>
  );
}

function Hint({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1.5 text-caption text-slate">
      {children}
    </p>
  );
}

export function TextField({
  label,
  value,
  onChange,
  hint,
  placeholder,
  maxLength,
  type = "text",
  inputMode,
  autoComplete,
  error,
  onBlur,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  /** What is wrong with the value and what to do about it. */
  error?: string;
  onBlur?: () => void;
  placeholder?: string;
  maxLength?: number;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        inputMode={inputMode}
        autoComplete={autoComplete ?? "off"}
        className="mt-1.5"
        onBlur={onBlur}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-caption font-semibold text-danger">
          {error}
        </p>
      )}
      {hint && <Hint id={`${id}-hint`}>{hint}</Hint>}
    </div>
  );
}

/**
 * The address readers write to. A half-typed one is kept here and never saved, so the last one that works
 * stays on the owner's page; leaving the field says so.
 */
export function EmailField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const shown = draft ?? value;
  const broken = Boolean(shown.trim()) && !isEmail(shown);
  const live = isEmail(value) ? ` Your page still shows ${value}.` : "";
  return (
    <TextField
      label={label}
      type="email"
      value={shown}
      onChange={(next) => {
        setTyping(true);
        setDraft(next);
        if (!next.trim() || isEmail(next)) onChange(next.trim());
      }}
      onBlur={() => {
        setTyping(false);
        if (!broken) setDraft(null);
      }}
      error={
        broken && !typing
          ? `This isn't a full email address, such as you@example.com, so it isn't saved.${live}`
          : undefined
      }
      maxLength={200}
      autoComplete="email"
      inputMode="email"
    />
  );
}

export function TextArea({
  label,
  value,
  onChange,
  hint,
  placeholder,
  maxLength,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        rows={rows}
        className="mt-1.5 resize-y"
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint && <Hint id={`${id}-hint`}>{hint}</Hint>}
    </div>
  );
}

/** A native select: the phone's own picker beats any custom menu here. */
export function Select<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: Record<T, string>;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="mt-1.5 h-9 w-full rounded-md border border-input bg-card px-2.5 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-small"
      >
        {(Object.keys(options) as T[]).map((k) => (
          <option key={k} value={k}>
            {options[k]}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="text-small font-semibold">
          {label}
        </label>
        {hint && <Hint id={`${id}-hint`}>{hint}</Hint>}
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-0.5"
      />
    </div>
  );
}

/**
 * Changes one list item: a patch, or a function of the item as it is now. The function form is for
 * results that arrive after a wait, so they merge with whatever the owner typed meanwhile.
 */
export type ItemUpdate<T> = (patch: Partial<T> | ((current: T) => Partial<T>)) => void;

/** A new list, or a function of the list as it is when the change lands. */
export type ListChange<T> = T[] | ((current: T[]) => T[]);

/** Applies a ListChange to the current list. */
export const applyListChange = <T,>(change: ListChange<T>, current: T[]): T[] =>
  typeof change === "function" ? change(current) : change;

/** A list of items with add, remove (undoable) and reorder. */
export function ListEditor<T extends { id: string }>({
  items,
  onChange,
  max,
  addLabel,
  makeItem,
  itemTitle,
  render,
  adder,
}: {
  items: T[];
  onChange: (change: ListChange<T>) => void;
  max: number;
  addLabel: string;
  makeItem: () => T;
  itemTitle: (item: T, index: number) => string;
  render: (item: T, update: ItemUpdate<T>) => ReactNode;
  /** Replaces the add button, for items that start from something other than a blank form. */
  adder?: ReactNode;
}) {
  // Applied to the list as it is when the update lands, so a capture that returns after a wait
  // doesn't undo what the owner typed meanwhile.
  const update = (id: string, patch: Parameters<ItemUpdate<T>>[0]) =>
    onChange((current) =>
      current.map((it) => (it.id === id ? { ...it, ...(typeof patch === "function" ? patch(it) : patch) } : it)),
    );
  const move = (i: number, d: -1 | 1) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d]!, next[i]!];
    onChange(next);
  };
  const remove = (i: number) => {
    const removed = items[i]!;
    const title = itemTitle(removed, i);
    onChange(items.filter((_, j) => j !== i));
    toast(`Removed “${title}”`, {
      action: {
        label: "Undo",
        onClick: () => onChange([...items.slice(0, i), removed, ...items.slice(i)].slice(0, max)),
      },
    });
  };
  return (
    <div className="flex flex-col gap-3">
      {items.map((item, i) => (
        <div key={item.id} className="rounded-xl bg-mist ring-1 ring-rule/70">
          <div className="flex items-center gap-0.5 border-b border-rule/70 py-1 pr-1 pl-3.5">
            <span className="mr-auto truncate text-small font-semibold">{itemTitle(item, i)}</span>
            <Button variant="ghost" size="icon" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
              <ArrowUpIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Move down"
              disabled={i === items.length - 1}
              onClick={() => move(i, 1)}
            >
              <ArrowDownIcon />
            </Button>
            <Button variant="ghost" size="icon" aria-label={`Remove ${itemTitle(item, i)}`} onClick={() => remove(i)}>
              <XIcon />
            </Button>
          </div>
          <div className="flex flex-col gap-4 p-3.5">{render(item, (patch) => update(item.id, patch))}</div>
        </div>
      ))}
      {items.length < max ? (
        (adder ?? (
          <button
            type="button"
            onClick={() => onChange([...items, makeItem()])}
            className="flex h-9 w-full items-center justify-center gap-2 rounded-md border border-dashed border-rule-strong text-small font-medium text-ink transition-colors hover:bg-muted"
          >
            <PlusIcon className="size-4" aria-hidden />
            {addLabel}
          </button>
        ))
      ) : (
        <p className="text-caption text-slate">You&apos;ve reached the limit of {max}.</p>
      )}
    </div>
  );
}

/** Free-text list edited one line per item, e.g. bullet points. */
export function LinesField({
  label,
  value,
  onChange,
  hint,
  max,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
  hint?: string;
  max: number;
}) {
  const [text, setText] = useState(value.join("\n"));
  return (
    <TextArea
      label={label}
      hint={hint}
      rows={Math.max(3, Math.min(8, value.length + 1))}
      value={text}
      onChange={(t) => {
        setText(t);
        onChange(
          t
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean)
            .slice(0, max),
        );
      }}
    />
  );
}

/** Skills and tags: type and press Enter or comma. */
export function TagsField({
  label,
  value,
  onChange,
  max,
  hint,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
  max: number;
  hint?: string;
}) {
  const [draft, setDraft] = useState("");
  const id = useId();
  const add = () => {
    const parts = draft
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...value];
    for (const p of parts)
      if (!next.some((x) => x.toLowerCase() === p.toLowerCase()) && next.length < max) next.push(p.slice(0, 40));
    onChange(next);
    setDraft("");
  };
  return (
    <div className="min-w-0">
      <Label htmlFor={id}>{label}</Label>
      {value.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {value.map((t) => (
            <li
              key={t}
              className="flex max-w-full items-center gap-0.5 rounded-none border border-rule bg-card py-0.5 pr-0.5 pl-3 text-small"
            >
              <span className="truncate">{t}</span>
              <button
                type="button"
                aria-label={`Remove ${t}`}
                onClick={() => onChange(value.filter((x) => x !== t))}
                className="grid size-8 shrink-0 place-items-center rounded-none text-slate transition-colors hover:bg-mist hover:text-ink"
              >
                <XIcon className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          }
        }}
        onBlur={add}
        enterKeyHint="done"
        placeholder={value.length >= max ? `You've reached the limit of ${max}.` : "Type and press Enter"}
        disabled={value.length >= max}
        className="mt-2"
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint && <Hint id={`${id}-hint`}>{hint}</Hint>}
    </div>
  );
}
