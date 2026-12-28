const STEPS = { link: "Your link", resume: "Résumé", work: "Your work", publish: "Review and publish" } as const;
type StepKey = keyof typeof STEPS;

/**
 * Where the owner is in setup. The address step is the first, and the editor is the last. The résumé step is
 * left out, and the rest numbered without it, while no service can read a PDF.
 */
export function SetupSteps({ current, canImport }: { current: StepKey; canImport: boolean }) {
  const steps = (Object.keys(STEPS) as StepKey[]).filter((key) => canImport || key !== "resume");
  const at = steps.indexOf(current);
  return (
    <ol aria-label="Setup steps" className="flex flex-wrap gap-x-5 gap-y-1 text-caption text-slate">
      {steps.map((key, i) => (
        <li
          key={key}
          aria-current={i === at ? "step" : undefined}
          className={i === at ? "font-semibold text-ink" : i < at ? "text-ink" : undefined}
        >
          {i + 1}. {STEPS[key]}
        </li>
      ))}
    </ol>
  );
}
