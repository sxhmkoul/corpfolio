import "server-only";
import { transform, type Visitor } from "lightningcss";
import { MEDIA_BASE, mediaUrl } from "@/lib/media/url";
import { isMediaKey, mediaFolder } from "@/lib/media/validate";
import { CUSTOM_CSS_LIMITS } from "@/lib/profile/schema";
import { nestsDeeperThan } from "./nesting";
import { MAX_CSS_BYTES, SANITISER_VERSION } from "./serve";

/**
 * Turns an owner's CSS into CSS that is safe to serve on their site, and says what it dropped and why.
 * Only this function's output is ever served. It parses with lightningcss and walks the tree against an
 * allow-list: a few at-rules, no functions that load or compute images, and url() only for the owner's own
 * uploads. A URL can hide in several places (plain values, typed image values, token lists in custom
 * properties and var() fallbacks), so the Url, Image, Function and Token visitors all report to the
 * declaration they sit in, and the declaration is removed when it is left.
 */

export { MAX_CSS_BYTES };

export type CssDiagnostic = { line: number; item: string; reason: string };
export type SanitiseResult =
  | { ok: true; css: string; images: string[]; diagnostics: CssDiagnostic[]; version: number }
  | { ok: false; reason: string };

const REASON = {
  remote: "Loads from another website",
  notOwn: "Only your own uploaded images can be used",
  fonts: "Fonts come from the font picker in Customise theme",
  unsupported: "Not supported in custom CSS",
  invalid: "Not valid CSS",
} as const;

/** Far more than hand-written CSS uses. Parsing time grows with depth too, so this also keeps a save quick. */
const MAX_DEPTH = 16;
const UNCHECKED = "Couldn't check your CSS just now";

const ALLOWED_RULES = new Set(["style", "media", "supports", "container", "starting-style", "nested-declarations"]);
const AT_RULE_NAMES: Record<string, string> = {
  "layer-block": "@layer",
  "layer-statement": "@layer",
  "font-face": "@font-face",
  "font-palette-values": "@font-palette-values",
  "font-feature-values": "@font-feature-values",
  "counter-style": "@counter-style",
  "moz-document": "@document",
  "view-transition": "@view-transition",
  "nested-declarations": "declarations",
};
const BLOCKED_FUNCTIONS = new Set([
  "image-set",
  "-webkit-image-set",
  "cross-fade",
  "-webkit-cross-fade",
  "image",
  "element",
  "-moz-element",
  "paint",
  "src",
  "attr",
  "expression",
]);
const BLOCKED_PROPERTIES = new Set(["behavior", "-moz-binding"]);
const SAFE_IMAGES = new Set(["url", "gradient", "none"]);

/** The media key a url() names when it is one of this owner's uploads; otherwise why it is refused. */
function checkUrl(raw: string, ownerId: string): { key: string } | { reason: string } {
  const url = raw.trim();
  const base = [MEDIA_BASE, "/media/"].find((b) => url.startsWith(b));
  if (!base) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(url) && !/^https?:/i.test(url)) return { reason: REASON.notOwn };
    return /^(https?:)?\/\//i.test(url) ? { reason: REASON.remote } : { reason: REASON.notOwn };
  }
  const key = url.slice(base.length);
  // No query, fragment, escapes or traversal: the key must be exactly one this app could have made.
  if (/[?#%\\]/.test(key) || key.includes("..") || !isMediaKey(key)) return { reason: REASON.notOwn };
  if (!key.startsWith(`${mediaFolder(ownerId)}/`)) return { reason: REASON.notOwn };
  return { key };
}

/** A declaration's real property name, including ones lightningcss keeps as custom or unparsed. */
function propertyName(d: { property: string; value: unknown }): string {
  const v = d.value as { name?: string; propertyId?: { property?: string } };
  if (d.property === "custom") return v.name ?? "custom";
  if (d.property === "unparsed") return v.propertyId?.property ?? "unparsed";
  return d.property;
}

/**
 * A property with nothing after its colon. CSS treats it as invalid and browsers drop it, and the parser
 * would keep adding whitespace to it on every pass, so it is dropped here and listed instead. An empty custom
 * property is valid CSS and stays.
 */
function isBlank(d: { property: string; value: unknown }): boolean {
  if (d.property !== "unparsed") return false;
  const tokens = (d.value as { value: { type: string; value?: { type: string } }[] }).value;
  return tokens.every((t) => t.type === "token" && t.value?.type === "white-space");
}

/** The raw condition of an at-rule that has one, as text to search. */
function conditionText(rule: { type: string; value?: unknown }): string {
  const v = rule.value as { query?: unknown; condition?: unknown } | undefined;
  return ["media", "container", "supports"].includes(rule.type) ? JSON.stringify(v?.query ?? v?.condition ?? null) : "";
}

/**
 * Escapes "<" so the output can never close the style element it sits in. The one "<" left as it is is a range
 * operator, which the parser always writes with a space or "=" after it.
 */
function escapeAngles(css: string): string {
  let out = "";
  let quote = "";
  let depth = 0;
  let rangePrelude = false; // inside @media or @container before its "{"
  for (let i = 0; i < css.length; i++) {
    const c = css[i]!;
    if (quote) {
      if (c === "\\") {
        out += c + (css[i + 1] ?? "");
        i++;
        continue;
      }
      if (c === quote) quote = "";
      out += c === "<" ? "\\3c " : c;
      continue;
    }
    if (c === "\\") {
      out += css[i + 1] === "<" ? "\\3c " : c + (css[i + 1] ?? "");
      i++;
      continue;
    }
    // The parser keeps some comments. Inside a value an empty one must stay, or the words around it would join up.
    if (c === "/" && css[i + 1] === "*") {
      i = css.indexOf("*/", i + 2) + 1;
      if (depth > 0) out += "/**/";
      else if (css[i + 1] === "\n") i++;
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}") depth--;
    if (c === '"' || c === "'") quote = c;
    else if (c === "@") rangePrelude = /^@(media|container)\b/i.test(css.slice(i, i + 11));
    else if (c === "{" || c === "}" || c === ";") rangePrelude = false;
    out += c === "<" && !(rangePrelude && /[ =]/.test(css[i + 1] ?? "")) ? "\\3c " : c;
  }
  return out;
}

function pass(source: string, ownerId: string) {
  const dropped: CssDiagnostic[] = [];
  const unreadableRules: number[] = [];
  const images = new Set<string>();
  const ruleLines: number[] = [];
  let inDeclaration = false;
  let blocked: { reason: string; line?: number } | null = null;
  const block = (reason: string, line?: number) => {
    blocked ??= { reason, line };
  };
  const currentLine = () => ruleLines.at(-1) ?? 1;

  const visitor: Visitor<never> = {
    Rule(rule) {
      const loc = (rule as { value?: { loc?: { line: number } } }).value?.loc;
      const line = (loc?.line ?? 0) + 1;
      ruleLines.push(line);
      if (!ALLOWED_RULES.has(rule.type)) {
        const name =
          rule.type === "unknown"
            ? `@${(rule.value as { name: string }).name}`
            : (AT_RULE_NAMES[rule.type] ?? `@${rule.type}`);
        const reason =
          rule.type === "import" ? REASON.remote : rule.type === "font-face" ? REASON.fonts : REASON.unsupported;
        dropped.push({ line, item: name, reason });
        return [];
      }
      const condition = conditionText(rule);
      // A supports condition is kept as raw text the visitors never see; refuse any that mentions a URL or escapes.
      // A typed range is stored by name, so a "<" in any condition is stray text.
      if (condition.includes("<") || (rule.type === "supports" && /url|image|\\/i.test(condition))) {
        dropped.push({ line, item: `@${rule.type}`, reason: REASON.unsupported });
        return [];
      }
      // "@media (min-width 600px)": the parser keeps a condition it can't read, and it would never match.
      if (rule.type !== "supports" && condition.includes('"type":"unknown"')) {
        dropped.push({ line, item: `@${rule.type}`, reason: REASON.invalid });
        unreadableRules.push(line);
        return [];
      }
    },
    RuleExit() {
      ruleLines.pop();
    },
    Declaration(d) {
      inDeclaration = true;
      blocked = null;
      const name = propertyName(d);
      if (isBlank(d)) block(REASON.invalid);
      if (BLOCKED_PROPERTIES.has(name) || name.startsWith("-ms-")) block(REASON.unsupported);
    },
    DeclarationExit(d) {
      inDeclaration = false;
      if (!blocked) return;
      const { reason, line } = blocked as { reason: string; line?: number };
      blocked = null;
      dropped.push({ line: line ?? currentLine(), item: propertyName(d), reason });
      return [];
    },
    Url(u) {
      const checked = checkUrl(u.url, ownerId);
      if ("key" in checked) {
        images.add(checked.key);
        return { ...u, url: mediaUrl(checked.key) };
      }
      if (inDeclaration) block(checked.reason, u.loc.line);
      // Outside a declaration a URL cannot load anything here, but it still never reaches the output.
      return { ...u, url: "about:invalid" };
    },
    Image(image) {
      if (!SAFE_IMAGES.has(image.type)) block(REASON.unsupported);
    },
    Function(f) {
      if (BLOCKED_FUNCTIONS.has(f.name.toLowerCase())) block(REASON.unsupported);
    },
    Token(t) {
      if (t.type !== "ident") return;
      const ident = t.value.toLowerCase();
      // "progid:" is old IE filter code; a bare "url" ident is a url() broken up by a comment or escape trick.
      if (ident === "progid") block(REASON.unsupported);
      if (ident === "url") block(REASON.notOwn);
    },
  };

  const result = transform({
    filename: "custom.css",
    code: Buffer.from(source),
    errorRecovery: true,
    visitor,
  });
  // Unknown at-rules and unreadable conditions are already reported by name above.
  const warnings = result.warnings.filter((w) => !w.message.startsWith("Unknown at rule"));
  for (const line of unreadableRules) {
    const i = warnings.findIndex((w) => w.loc.line >= line);
    if (i !== -1) warnings.splice(i, 1);
  }
  const unreadable = warnings.map((w) => ({ line: w.loc.line, item: "unreadable CSS", reason: REASON.invalid }));
  return { css: escapeAngles(Buffer.from(result.code).toString()), images: [...images], dropped, unreadable };
}

/** The drops in line order, cut to what a stored record can hold. */
function listed(all: CssDiagnostic[]): CssDiagnostic[] {
  const { diagnostics: max, text } = CUSTOM_CSS_LIMITS;
  const rows = all
    .sort((a, b) => a.line - b.line)
    // Never cut between the two halves of an emoji: the database refuses half a character.
    .map((d) =>
      d.item.length > text ? { ...d, item: `${d.item.slice(0, text - 1).replace(/[\uD800-\uDBFF]$/, "")}…` } : d,
    );
  if (rows.length <= max) return rows;
  const rest = rows.length - (max - 1);
  return [
    ...rows.slice(0, max - 1),
    { line: rows[max - 1]!.line, item: `${rest} more`, reason: "Fix the ones above to see the rest" },
  ];
}

export function sanitiseCss(source: string, ownerId: string): SanitiseResult {
  if (Buffer.byteLength(source, "utf8") > MAX_CSS_BYTES) return { ok: false, reason: "Over the 16 KiB limit" };
  if (nestsDeeperThan(source, MAX_DEPTH)) return { ok: false, reason: `Nested more than ${MAX_DEPTH} levels deep` };
  try {
    const first = pass(source, ownerId);
    if (first.css.length > CUSTOM_CSS_LIMITS.css) return { ok: false, reason: "Too long once its nesting is laid out" };
    if (first.images.length > CUSTOM_CSS_LIMITS.images)
      return { ok: false, reason: `Uses more than ${CUSTOM_CSS_LIMITS.images} images` };
    // The output must come back unchanged: anything a second pass would still drop means the rules missed a case.
    // What it merely can't read, such as ":hovr", is already listed and browsers ignore it.
    const second = pass(first.css, ownerId);
    if (second.css !== first.css || second.dropped.length > 0 || /<(?![ =])/.test(first.css))
      return { ok: false, reason: UNCHECKED };
    const diagnostics = listed([...first.dropped, ...first.unreadable]);
    return { ok: true, css: first.css.trim(), images: first.images, diagnostics, version: SANITISER_VERSION };
  } catch {
    return { ok: false, reason: UNCHECKED };
  }
}
