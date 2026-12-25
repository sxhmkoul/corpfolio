const NUMBER = /\d+(?:,\d+)*(?:\.\d+)?/g;
const PLAIN = /^(?:0|[1-9]\d*)(?:\.\d+)?$/;
const THOUSANDS = /^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/;
/** Lakhs and crores: 1,20,000. */
const LAKHS = /^\d{1,2}(?:,\d{2})+,\d{3}(?:\.\d+)?$/;
const YEAR = /^(?:19|20)\d\d$/;

/**
 * How to count up to a figure: a function from progress (0 to 1) to the text to show, in the figure's own
 * style of commas and decimals. Null for a figure that isn't one amount, like "24/7", "4.8 of 5" or a year.
 */
export function counting(value: string): ((progress: number) => string) | null {
  const found = [...value.matchAll(NUMBER)];
  const match = found[0];
  if (found.length !== 1 || !match) return null;
  const [raw] = match;
  if (YEAR.test(value.trim())) return null;
  const locale = PLAIN.test(raw) || THOUSANDS.test(raw) ? "en-US" : LAKHS.test(raw) ? "en-IN" : null;
  const target = Number(raw.replaceAll(",", ""));
  if (!locale || !target) return null;
  const decimals = raw.split(".")[1]?.length ?? 0;
  const format = new Intl.NumberFormat(locale, {
    useGrouping: raw.includes(","),
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const before = value.slice(0, match.index);
  const after = value.slice(match.index + raw.length);
  return (progress) => (progress >= 1 ? value : before + format.format(target * Math.max(0, progress)) + after);
}
