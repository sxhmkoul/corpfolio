"use client";

import { CheckIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { SetupStep, SetupStepKey } from "@/lib/profile/progress";

/** The editor group each step opens. */
const STEP_GROUP: Record<Exclude<SetupStepKey, "publish">, string> = {
  basics: "group-basics",
  highlights: "group-highlights",
  work: "group-projects",
  contact: "group-contact",
};

export function openGroup(id: string) {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLDetailsElement)) return;
  el.open = true;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  el.querySelector<HTMLElement>("input, textarea, select")?.focus({ preventScroll: true });
}

/**
 * The short first run: what a page needs before it goes out, then Publish, then what makes it stronger.
 * Nothing in the last part holds the link back.
 */
export function SetupChecklist({
  steps,
  published,
  onPublish,
}: {
  steps: SetupStep[];
  published: boolean;
  onPublish: () => Promise<boolean>;
}) {
  const [pending, start] = useTransition();
  const needed = steps.filter((s) => s.needed);
  const extra = steps.filter((s) => !s.needed && !s.done);
  const ready = needed.every((s) => s.done || s.key === "publish");
  const live = published && ready;

  const publish = () =>
    start(async () => {
      const ok = await onPublish().catch(() => false);
      if (ok) toast.success("Your page is live");
      else toast.error("Couldn't publish. Check your connection and try again.");
    });

  return (
    <section aria-labelledby="setup-title" className="mb-6 border border-ink bg-card p-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="setup-title" className="text-lead font-semibold">
          {live ? "Make your page stronger" : "Get your link out"}
        </h2>
        {!live && (
          <p className="tabular text-small text-slate">
            {needed.filter((s) => s.done).length} of {needed.length} done
          </p>
        )}
      </div>
      {live ? (
        <p className="mt-1 text-small text-slate">Your link works now. These give readers more to go on.</p>
      ) : (
        <ol className="mt-4 flex flex-col">
          {needed.map((step) => (
            <li key={step.key} className="border-t border-rule first:border-t-0">
              {step.key === "publish" ? (
                <div className="flex flex-wrap items-center gap-3 py-3">
                  <StepMark done={step.done} />
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="text-small font-semibold">{step.label}</p>
                    <p className="text-caption text-slate">
                      {ready ? step.hint : "Finish the steps above first, so readers know who you are."}
                    </p>
                  </div>
                  {!step.done && (
                    <Button disabled={!ready || pending} onClick={publish}>
                      {pending ? "Publishing…" : "Publish"}
                    </Button>
                  )}
                </div>
              ) : (
                <StepButton step={step} />
              )}
            </li>
          ))}
        </ol>
      )}
      {extra.length > 0 && (
        <>
          {!live && (
            <h3 className="mt-2 border-t border-rule pt-4 text-small text-slate">
              Worth adding, now or after you publish
            </h3>
          )}
          <ul className={live ? "mt-3 flex flex-col" : "flex flex-col"}>
            {extra.map((step) => (
              <li key={step.key} className="border-t border-rule first:border-t-0">
                <StepButton step={step} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** One thing to add. It opens the fields for it. */
function StepButton({ step }: { step: SetupStep }) {
  return (
    <button
      type="button"
      onClick={() => openGroup(STEP_GROUP[step.key as Exclude<SetupStepKey, "publish">])}
      className="flex w-full items-center gap-3 py-3 text-left underline-offset-4 hover:underline"
    >
      <StepMark done={step.done} />
      <span className="min-w-0 flex-1">
        <span className={`block text-small font-semibold ${step.done ? "text-slate line-through" : ""}`}>
          {step.label}
        </span>
        {!step.done && <span className="block text-caption text-slate">{step.hint}</span>}
      </span>
    </button>
  );
}

function StepMark({ done }: { done: boolean }) {
  return done ? (
    <span className="grid size-6 shrink-0 place-items-center rounded-none bg-postbox text-white">
      <CheckIcon className="size-3.5" aria-hidden />
      <span className="sr-only">Done:</span>
    </span>
  ) : (
    <span className="size-6 shrink-0 rounded-none border-2 border-rule-strong" aria-hidden />
  );
}
