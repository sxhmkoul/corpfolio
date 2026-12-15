import "server-only";
import { transform, type Visitor } from "lightningcss";
import { MEDIA_BASE, mediaUrl } from "@/lib/media/url";
import { isMediaKey, mediaFolder } from "@/lib/media/validate";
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

/** Escapes "<" in strings and token lists, so the output can never close the style element it sits in. */
function escapeAngles(css: string): string {
  let out = "";
  let quote = "";
  let rangePrelude = false; // inside @media, @container or @supports before its "{": "<" is a range operator there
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
    if (c === '"' || c === "'") quote = c;
    else if (c === "@") rangePrelude = /^@(media|container|supports)\b/i.test(css.slice(i, i + 11));
    else if (c === "{" || c === ";") rangePrelude = false;
    out += c === "<" && !rangePrelude ? "\\3c " : c;
  }
  return out;
}

function pass(source: string, ownerId: string) {
  const diagnostics: CssDiagnostic[] = [];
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
        diagnostics.push({ line, item: name, reason });
        return [];
      }
      // A supports condition is kept as raw text the visitors never see; refuse any that mentions a URL or escapes.
      if (
        rule.type === "supports" &&
        /url|image|\\/i.test(JSON.stringify((rule as { value: { condition: unknown } }).value.condition))
      ) {
        diagnostics.push({ line, item: "@supports", reason: REASON.unsupported });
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
      diagnostics.push({ line: line ?? currentLine(), item: propertyName(d), reason });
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
  for (const w of result.warnings)
    // Unknown at-rules are already reported by name above.
    if (!w.message.startsWith("Unknown at rule"))
      diagnostics.push({ line: w.loc.line, item: "unreadable CSS", reason: REASON.invalid });
  return { css: escapeAngles(Buffer.from(result.code).toString()), images: [...images], diagnostics };
}

export function sanitiseCss(source: string, ownerId: string): SanitiseResult {
  if (Buffer.byteLength(source, "utf8") > MAX_CSS_BYTES) return { ok: false, reason: "Over the 16 KiB limit" };
  try {
    const first = pass(source, ownerId);
    // The output must come back unchanged: anything a second pass would still drop means the rules missed a case.
    const second = pass(first.css, ownerId);
    if (second.css !== first.css || second.diagnostics.length > 0)
      return { ok: false, reason: "Couldn't check your CSS just now" };
    const diagnostics = first.diagnostics.sort((a, b) => a.line - b.line);
    return { ok: true, css: first.css.trim(), images: first.images, diagnostics, version: SANITISER_VERSION };
  } catch {
    return { ok: false, reason: "Couldn't check your CSS just now" };
  }
}
