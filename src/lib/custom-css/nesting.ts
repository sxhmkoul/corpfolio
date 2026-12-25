const CLOSES: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

/** Where the string or comment starting at `i` ends: the index of its last character. */
function endOfSkipped(css: string, i: number): number {
  if (css[i] === "/") {
    const end = css.indexOf("*/", i + 2);
    return end === -1 ? css.length : end + 1;
  }
  for (let j = i + 1; j < css.length; j++) {
    if (css[j] === "\\") j++;
    else if (css[j] === css[i]) return j;
    // An unclosed string ends at the line break, and what follows is ordinary CSS again.
    else if (css[j] === "\n") return j;
  }
  return css.length;
}

/**
 * Whether brackets nest deeper than `max`. The CSS parser recurses natively with no limit of its own, so deep
 * nesting overflows the stack and ends the whole process, which no try/catch can stop. This runs before it.
 *
 * It may only ever count too many levels, never too few. A quote or comment mark inside ( ) can be plain text in
 * an unquoted url(), so there its opening brackets still count and its closing ones don't.
 */
export function nestsDeeperThan(source: string, max: number): boolean {
  const css = source.replace(/\r\n?|\f/g, "\n");
  const open: string[] = [];
  let parens = 0;
  let uncertain = 0;
  for (let i = 0; i < css.length; i++) {
    const c = css[i]!;
    if (c === "\\") i++;
    else if (c === '"' || c === "'" || (c === "/" && css[i + 1] === "*")) {
      const end = endOfSkipped(css, i);
      if (parens > 0) uncertain += css.slice(i, end + 1).match(/[([{]/g)?.length ?? 0;
      i = end;
    } else if (c === "(" || c === "[" || c === "{") {
      open.push(c);
      if (c === "(") parens++;
    } else if (c in CLOSES && open.at(-1) === CLOSES[c]) {
      open.pop();
      if (c === ")") parens--;
    }
    if (open.length + uncertain > max) return true;
  }
  return false;
}
