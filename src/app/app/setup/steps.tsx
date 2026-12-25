/** Where the owner is in setup. The address step is the first, and the editor is the last. */
const STEPS = ["Your link", "Résumé", "Your work", "Review and publish"] as const;

export function SetupSteps({ current }: { current: 1 | 2 | 3 | 4 }) {
  return (
    <ol aria-label="Setup steps" className="flex flex-wrap gap-x-5 gap-y-1 text-caption text-slate">
      {STEPS.map((label, i) => {
        const n = i + 1;
        return (
          <li
            key={label}
            aria-current={n === current ? "step" : undefined}
            className={n === current ? "font-semibold text-ink" : n < current ? "text-ink" : undefined}
          >
            {n}. {label}
          </li>
        );
      })}
    </ol>
  );
}
