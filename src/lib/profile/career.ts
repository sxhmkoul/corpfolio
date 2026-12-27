import type { ProfileData } from "./schema";

/**
 * A career as time: each job from the month it began to the month it ended, read from dates people type in their
 * own way. Months are counted from year 0, so they can be subtracted. A job whose dates can't be read is left out
 * rather than guessed.
 */
export type Job = {
  id: string;
  role: string;
  company: string;
  /** The first month, and the month after the last one. Null while the job goes on. */
  from: number;
  to: number | null;
  /** Whether both ends name a month. "2019" to "2022" is only true to the year. */
  exact: boolean;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const NAMED = new RegExp(`\\b(${MONTHS.join("|")})[a-z]*\\b`, "i");
const YEAR = /(?<!\d)(?:19|20)\d\d(?!\d)/;
const MONTH_FIRST = /(?<!\d)(0?[1-9]|1[0-2])\s?[/.-]\s?(?:19|20)\d\d(?!\d)/;
const YEAR_FIRST = /(?<!\d)(?:19|20)\d\d\s?[/.-]\s?(0?[1-9]|1[0-2])(?!\d)/;
const ONGOING = /^(?:|.*\b(?:present|now|current|currently|today|ongoing|till date|to date)\b.*)$/i;

/** The month a date names, or the first month of its year when it only names that. Null when it names neither. */
export function readMonth(text: string): { month: number; exact: boolean } | null {
  const year = YEAR.exec(text)?.[0];
  if (!year) return null;
  const named = NAMED.exec(text)?.[1]?.toLowerCase();
  const digits = (MONTH_FIRST.exec(text) ?? YEAR_FIRST.exec(text))?.[1];
  const index = named ? MONTHS.findIndex((m) => m.toLowerCase() === named) : digits ? Number(digits) - 1 : null;
  return { month: Number(year) * 12 + (index ?? 0), exact: index !== null };
}

/** The jobs whose dates can be read, oldest first. */
export function careerOf(experience: ProfileData["experience"], now: number): Job[] {
  return experience
    .flatMap((e): Job[] => {
      const start = readMonth(e.start);
      if (!start || start.month > now) return [];
      const job = { id: e.id, role: e.role || e.company, company: e.role ? e.company : "", from: start.month };
      const end = readMonth(e.end);
      if (!end) return ONGOING.test(e.end.trim()) ? [{ ...job, to: null, exact: start.exact }] : [];
      // A month counts to its end. A year is where the next job usually begins, unless it all happened in that year.
      const sameYear = Math.floor(end.month / 12) === Math.floor(start.month / 12);
      const to = end.exact ? end.month + 1 : end.month + (sameYear ? 12 : 0);
      return to > start.month ? [{ ...job, to: Math.min(to, now), exact: start.exact && end.exact }] : [];
    })
    .filter((j) => j.to === null || j.to > j.from)
    .sort((a, b) => a.from - b.from || (a.to ?? Infinity) - (b.to ?? Infinity));
}

/** The month a moment falls in, as a career counts them. One more than it, so the current month is on the line. */
export const monthOf = (time: Date) => time.getUTCFullYear() * 12 + time.getUTCMonth() + 1;

export const monthLabel = (month: number) => `${MONTHS[Math.floor(month) % 12]} ${Math.floor(month / 12)}`;

/** How long a job lasted, only as closely as its dates say: "2 yr 9 mo", "3 yr", or nothing. */
export function lengthOf(job: Job, now: number): string {
  const months = (job.to ?? now) - job.from;
  const years = Math.floor(months / 12);
  if (!job.exact) {
    if (job.to === null) return `Since ${Math.floor(job.from / 12)}`;
    return years > 0 && months % 12 === 0 ? `${years} yr` : "";
  }
  return [years > 0 && `${years} yr`, months % 12 > 0 && `${months % 12} mo`].filter(Boolean).join(" ");
}

/** How much of the career was behind them at the end of each job, from 0 to 1. Time in two jobs counts once. */
export function heightsOf(jobs: readonly Job[], now: number): number[] {
  let worked = 0;
  let until = -Infinity;
  const totals = jobs.map((j) => {
    const to = j.to ?? now;
    worked += Math.max(0, to - Math.max(j.from, until));
    until = Math.max(until, to);
    return worked;
  });
  return totals.map((t) => (worked > 0 ? t / worked : 1));
}

/** The job at a moment: the one begun last, of those going on then. */
export function jobAt(jobs: readonly Job[], month: number): number {
  return jobs.findLastIndex((j) => j.from <= month && (j.to === null || month < j.to));
}

export type Step = { from: number; to: number; level: number; job: number };

/** A gap between jobs stays a little above the ground, so the line never seems to break off. */
const GAP = 0.06;
const FIRST = 0.2;

/** The career as a flight of steps from its first month to now: each job stands as high as the time worked by its end. */
export function stepsOf(jobs: readonly Job[], now: number): Step[] {
  const heights = heightsOf(jobs, now);
  const edges = [...new Set([...jobs.flatMap((j) => [j.from, j.to ?? now]), now])].sort((a, b) => a - b);
  return edges.slice(1).map((to, i) => {
    const from = edges[i]!;
    const job = jobAt(jobs, from);
    return { from, to, job, level: job < 0 ? GAP : FIRST + (1 - FIRST) * heights[job]! };
  });
}

export type Tick = { month: number; label: string };

/** Marks for a time axis, no more than `most`: every so many years, or months for a career that has just begun. */
export function ticksFor(from: number, to: number, most: number): Tick[] {
  const step = [3, 6, 12, 24, 36, 60, 120, 240].find((s) => (to - from) / s <= most) ?? 240;
  const out: Tick[] = [];
  for (let month = Math.ceil(from / step) * step; month < to; month += step)
    out.push({ month, label: step < 12 ? monthLabel(month) : String(month / 12) });
  return out;
}

/** A project's result as a share of a hundred, or as one figure to set large. */
export type Figure = { text: string; caption: string; share: { before: number; after: number } | null };

const RISE = /\bfrom\s+(\d+(?:\.\d+)?)\s?%\s+to\s+(\d+(?:\.\d+)?)\s?%/i;
const PERCENT = /(?<![\d.,])(\d+(?:\.\d+)?)\s?%/;
/** A figure that says what it is: with a currency, or a unit like 3x or 2.1M. "In 3 months" is not a result. */
const AMOUNT =
  /[₹$€£]\s?\d[\d,.]*\d?\s?(?:[kKmMbBlL]|[bB]n|[cC]r|[lL]akh|[cC]rore)?\b|(?<![\d.,])\d[\d,.]*(?:x|×|k|K|M|bn|B)(?!\w)/;

/** The figure a result leads with, and the words around it. Null when the result has none worth setting large. */
export function figureOf(outcome: string): Figure | null {
  const caption = (at: number) => {
    // The clause it stands in: up to a semicolon, or a full stop that isn't a decimal point.
    const clauses = outcome.split(/(?<=;|[.!?](?=\s|$))/);
    let from = 0;
    for (const clause of clauses) {
      if (at < from + clause.length) return clause.trim().replace(/[;.]$/, "");
      from += clause.length;
    }
    return outcome;
  };
  const rise = RISE.exec(outcome);
  if (rise && Number(rise[1]) <= 100 && Number(rise[2]) <= 100)
    return {
      text: `${rise[2]}%`,
      caption: caption(rise.index),
      share: { before: Math.round(Number(rise[1])), after: Math.round(Number(rise[2])) },
    };
  const percent = PERCENT.exec(outcome);
  if (percent)
    return {
      text: `${percent[1]}%`,
      caption: caption(percent.index),
      share: Number(percent[1]) <= 100 ? { before: 0, after: Math.round(Number(percent[1])) } : null,
    };
  const amount = AMOUNT.exec(outcome);
  return amount ? { text: amount[0].trim(), caption: caption(amount.index), share: null } : null;
}
