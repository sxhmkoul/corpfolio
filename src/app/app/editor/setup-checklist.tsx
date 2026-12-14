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
  work: "group-experience",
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
 * The short first run. Four things make the page worth sending; the fifth
 * turns it on. Everything else in the editor stays optional.
 */
export function SetupChecklist({ steps, onPublish }: { steps: SetupStep[]; onPublish: () => Promise<boolean> }) {
  const [pending, start] = useTransition();
  const done = steps.filter((s) => s.done).length;
  const contentReady = steps.filter((s) => s.key !== "publish").every((s) => s.done);

  return (
    <section aria-labelledby="setup-title" className="mb-6 rounded-xl border bg-card p-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="setup-title" className="text-lead font-semibold">
          Finish your profile
        </h2>
        <p className="tabular text-small text-slate">
          {done} of {steps.length} done
        </p>
      </div>
      <p className="mt-1 text-small text-slate">These make your page worth sending. Everything else is optional.</p>
      <ol className="mt-4 flex flex-col">
        {steps.map((step) => (
          <li key={step.key} className="border-t border-rule first:border-t-0">
            {step.key === "publish" ? (
              <div className="flex items-center gap-3 py-3">
                <StepMark done={step.done} />
                <div className="min-w-0 flex-1">
                  <p className="text-small font-semibold">{step.label}</p>
                  <p className="text-caption text-slate">
                    {contentReady ? step.hint : "Finish the steps above first, so your page isn't empty."}
                  </p>
                </div>
                {!step.done && (
                  <Button
                    disabled={!contentReady || pending}
                    onClick={() =>
                      start(async () => {
                        if (await onPublish()) toast.success("Your page is live");
                      })
                    }
                  >
                    {pending ? "Publishing…" : "Publish"}
                  </Button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openGroup(STEP_GROUP[step.key as Exclude<SetupStepKey, "publish">])}
                className="flex w-full items-center gap-3 py-3 text-left transition-colors hover:text-postbox"
              >
                <StepMark done={step.done} />
                <span className="min-w-0 flex-1">
                  <span className={`block text-small font-semibold ${step.done ? "text-slate line-through" : ""}`}>
                    {step.label}
                  </span>
                  {!step.done && <span className="block text-caption text-slate">{step.hint}</span>}
                </span>
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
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
