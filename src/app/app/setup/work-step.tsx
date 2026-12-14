"use client";

import { LoaderCircleIcon, PlusIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { TextArea, TextField } from "../editor/fields";
import { saveSetupWork, type SetupWork } from "../actions";
import { SetupSteps } from "./steps";

type Kind = SetupWork["kind"];
type Item = Required<SetupWork> & { key: string };

const KINDS: { value: Kind; label: string; hint: string }[] = [
  { value: "site", label: "Live site", hint: "We take a screenshot of it." },
  { value: "repo", label: "GitHub repository", hint: "We show its description and languages." },
  { value: "writeup", label: "Private work", hint: "Describe it; no link or client names needed." },
];

/** The item as the server takes it, without the key that only tells cards apart on screen. */
const toWork = (i: Item): SetupWork => ({
  kind: i.kind,
  link: i.link,
  title: i.title,
  role: i.role,
  problem: i.problem,
  work: i.work,
  outcome: i.outcome,
});

const blank = (): Item => ({
  key: crypto.randomUUID(),
  kind: "site",
  link: "",
  title: "",
  role: "",
  problem: "",
  work: "",
  outcome: "",
});

/** Step three: two or three pieces of work become the first thing on the site. Skip is always there. */
export function WorkStep() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([blank()]);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<string[] | null>(null);
  const [saving, start] = useTransition();
  const [skipping, startSkip] = useTransition();

  const update = (key: string, patch: Partial<Item>) =>
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  const submit = (list: Item[], skip: boolean) =>
    (skip ? startSkip : start)(async () => {
      setError(null);
      const res = await saveSetupWork(list.map(toWork));
      if (!res.ok) return setError(res.error);
      if (res.value.notes.length > 0) return setNotes(res.value.notes);
      router.push("/app/profile");
    });

  if (notes) {
    return (
      <main className="mx-auto max-w-xl px-5 py-12 sm:py-16">
        <SetupSteps current={3} />
        <h1 className="mt-6 text-display font-extrabold">Your work is added</h1>
        <p className="mt-3 text-lead text-slate">Some links couldn&apos;t be captured. Their projects are kept:</p>
        <ul className="mt-6 flex flex-col gap-2 text-small">
          {notes.map((n) => (
            <li key={n} className="border border-rule bg-card px-3 py-2.5">
              {n}
            </li>
          ))}
        </ul>
        <Button size="lg" className="mt-8" onClick={() => router.push("/app/profile")}>
          Review and publish
        </Button>
      </main>
    );
  }

  const filled = items.some((i) => (i.kind === "writeup" ? i.title.trim() : i.link.trim()));
  return (
    <main className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
      <SetupSteps current={3} />
      <h1 className="mt-6 text-display font-extrabold">Show your work</h1>
      <p className="mt-3 text-lead text-slate">
        Add two or three things you made. They become the first thing people see on your site, before your experience.
      </p>

      <div className="mt-10 flex flex-col gap-6">
        {items.map((item, i) => (
          <WorkCard
            key={item.key}
            n={i + 1}
            item={item}
            onChange={(patch) => update(item.key, patch)}
            onRemove={items.length > 1 ? () => setItems((l) => l.filter((x) => x.key !== item.key)) : undefined}
          />
        ))}
        {items.length < 3 && (
          <Button variant="outline" onClick={() => setItems((l) => [...l, blank()])} className="self-start">
            <PlusIcon data-icon="inline-start" aria-hidden />
            Add another piece of work
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-6 border border-danger-edge bg-danger-wash px-3 py-2.5 text-small text-danger">
          {error}
        </p>
      )}

      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Button size="lg" onClick={() => submit(items, false)} disabled={!filled || saving || skipping}>
          {saving ? (
            <>
              <LoaderCircleIcon className="animate-spin" data-icon="inline-start" aria-hidden />
              Capturing your work…
            </>
          ) : (
            "Continue"
          )}
        </Button>
        <Button size="lg" variant="outline" onClick={() => submit([], true)} disabled={saving || skipping}>
          Skip for now
        </Button>
      </div>
      <p className="mt-3 text-caption text-slate">You can publish without work and add it later from your profile.</p>
    </main>
  );
}

function WorkCard({
  n,
  item,
  onChange,
  onRemove,
}: {
  n: number;
  item: Item;
  onChange: (patch: Partial<Item>) => void;
  onRemove?: () => void;
}) {
  const name = useId();
  return (
    <fieldset className="flex flex-col gap-5 border border-rule bg-card p-5 sm:p-6">
      {/* The legend names the group for assistive tech; it must be the fieldset's first child. */}
      <legend className="sr-only">Work {n}</legend>
      <div className="flex items-center justify-between gap-4">
        <p aria-hidden className="text-body font-semibold">
          Work {n}
        </p>
        {onRemove && (
          <Button variant="ghost" size="sm" onClick={onRemove} aria-label={`Remove work ${n}`}>
            <XIcon data-icon="inline-start" aria-hidden />
            Remove
          </Button>
        )}
      </div>

      <div role="radiogroup" aria-label={`Work ${n}: what is it?`} className="grid gap-2 sm:grid-cols-3">
        {KINDS.map((k) => (
          <label
            key={k.value}
            className="flex cursor-pointer gap-2.5 border border-rule bg-background p-3 transition-colors has-checked:border-ink has-focus-visible:outline-2 has-focus-visible:outline-ink"
          >
            <input
              type="radio"
              name={name}
              value={k.value}
              checked={item.kind === k.value}
              onChange={() => onChange({ kind: k.value })}
              className="mt-0.5 size-4 shrink-0 accent-ink"
            />
            <span>
              <span className="block text-small font-semibold">{k.label}</span>
              <span className="block text-caption text-slate">{k.hint}</span>
            </span>
          </label>
        ))}
      </div>

      {item.kind === "writeup" ? (
        <>
          <TextField
            label="Title"
            value={item.title}
            onChange={(title) => onChange({ title })}
            placeholder="Checkout that survives bad networks"
            maxLength={100}
          />
          <TextField
            label="Your role"
            value={item.role}
            onChange={(role) => onChange({ role })}
            placeholder="Design lead, with 2 engineers and a PM"
            maxLength={200}
          />
          <TextArea
            label="The problem"
            value={item.problem}
            onChange={(problem) => onChange({ problem })}
            maxLength={600}
            rows={2}
          />
          <TextArea label="What you did" value={item.work} onChange={(work) => onChange({ work })} maxLength={1200} />
          <TextArea
            label="Result"
            value={item.outcome}
            onChange={(outcome) => onChange({ outcome })}
            hint="A number helps: “failed payments down 38%”."
            maxLength={600}
            rows={2}
          />
        </>
      ) : (
        <>
          <TextField
            label={item.kind === "repo" ? "Repository address" : "Site address"}
            type="url"
            inputMode="url"
            value={item.link}
            onChange={(link) => onChange({ link })}
            placeholder={item.kind === "repo" ? "https://github.com/you/project" : "https://"}
            maxLength={500}
          />
          <TextField
            label="Title"
            value={item.title}
            onChange={(title) => onChange({ title })}
            hint={
              item.kind === "repo"
                ? "Leave empty to use the repository's name."
                : "Leave empty to use the page's title."
            }
            maxLength={100}
          />
          <TextField
            label="Your role, in one line"
            value={item.role}
            onChange={(role) => onChange({ role })}
            placeholder="Designed and built it, solo"
            maxLength={200}
          />
        </>
      )}
    </fieldset>
  );
}
