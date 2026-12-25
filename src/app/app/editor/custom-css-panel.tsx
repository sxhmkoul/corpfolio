"use client";

import { ImagePlusIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { SITE_HOOKS } from "@/components/site/hooks";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { imageUrl, insertAt, notSavedMessage, overLimit, usage } from "@/lib/custom-css/panel";
import { SANITISER_VERSION } from "@/lib/custom-css/serve";
import type { CssDiagnostic } from "@/lib/custom-css/sanitise";
import type { CustomCss } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { saveCustomCss, switchCustomCss, uploadImage } from "../actions";
import { useLeaveGuard } from "./use-leave-guard";

const SAVE_DELAY_MS = 1000;

type Status = "idle" | "saving" | "saved";

/**
 * Advanced: the owner's own CSS. It autosaves through the server's checker, which drops what it can't allow and
 * says why; the preview shows only what the server stored, so the preview and the live site always agree. A sheet
 * the checker refuses saves nothing, and the site keeps the last saved one.
 */
export function CustomCssPanel({
  initial,
  allowed,
  siteHref,
  onCss,
}: {
  initial: CustomCss;
  /** False when the operator has turned custom CSS off for every site. */
  allowed: boolean;
  /** The owner's site without custom CSS: their public page, or their preview while it is off. */
  siteHref: string;
  /** Tells the editor's preview which sheet to show; null shows none. */
  onCss: (css: string | null) => void;
}) {
  const id = useId();
  const [source, setSource] = useState(initial.source);
  const [enabled, setEnabled] = useState(initial.enabled);
  /** What the server last stored: the only CSS the preview and the site ever show. */
  const [saved, setSaved] = useState({
    css: initial.version === SANITISER_VERSION ? initial.css : "",
    diagnostics: initial.diagnostics as CssDiagnostic[],
  });
  const [status, setStatus] = useState<Status>("idle");
  const [refusal, setRefusal] = useState<string | null>(null);
  const [previewOff, setPreviewOff] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [, start] = useTransition();
  useLeaveGuard(status === "saving" || switching || refusal !== null);
  const box = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = useRef<string | null>(null);
  /** The text on screen, for callbacks that finish after more has been typed. */
  const text = useRef(initial.source);
  /** Counts edits, so a response may only say "Saved" when nothing has been typed since. */
  const latest = useRef(0);
  const storedEnabled = useRef(initial.enabled);
  const latestSwitch = useRef(0);

  const effective = allowed && enabled && !previewOff && saved.css ? saved.css : null;
  useEffect(() => onCss(effective), [effective, onCss]);

  const send = (next: string, n: number) => {
    pending.current = null;
    start(async () => {
      const res = await saveCustomCss(next).catch(() => null);
      if (res?.ok) setSaved({ css: res.value.css, diagnostics: res.value.diagnostics });
      if (n !== latest.current) return;
      if (res?.ok) {
        setRefusal(null);
        setStatus("saved");
      } else {
        setRefusal(
          res && !res.ok ? notSavedMessage(res.error) : "Couldn't save. Your site still uses the last saved version.",
        );
        setStatus("idle");
      }
    });
  };

  const change = (next: string, delay: number) => {
    text.current = next;
    setSource(next);
    clearTimeout(timer.current);
    const n = ++latest.current;
    if (overLimit(next)) {
      pending.current = null;
      setRefusal(notSavedMessage("Over the 16 KiB limit"));
      setStatus("idle");
      return;
    }
    setRefusal(null);
    setStatus("saving");
    pending.current = next;
    timer.current = setTimeout(() => send(next, n), delay);
  };

  const switchOn = (on: boolean) => {
    const n = ++latestSwitch.current;
    setEnabled(on);
    setSwitchError(null);
    setSwitching(true);
    start(async () => {
      const res = await switchCustomCss(on).catch(() => null);
      if (res?.ok) storedEnabled.current = on;
      if (n !== latestSwitch.current) return;
      setSwitching(false);
      if (res?.ok) return;
      setEnabled(storedEnabled.current);
      setSwitchError(`Couldn't turn your CSS ${on ? "on" : "off"}. Check your connection and try again.`);
    });
  };

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      if (pending.current !== null) void saveCustomCss(pending.current);
    },
    [],
  );

  const addImage = (picked: File) => {
    setUploadError(null);
    const form = new FormData();
    form.set("file", picked);
    start(async () => {
      const res = await uploadImage(form).catch(() => null);
      if (!res?.ok) {
        setUploadError(res && !res.ok ? res.error : "Couldn't upload that image. Check your connection and try again.");
        return;
      }
      const el = box.current;
      const now = text.current;
      const { value, caret } = insertAt(
        now,
        el?.selectionStart ?? now.length,
        el?.selectionEnd ?? now.length,
        imageUrl(res.value.key),
      );
      change(value, 0);
      requestAnimationFrame(() => {
        box.current?.focus();
        box.current?.setSelectionRange(caret, caret);
      });
    });
  };

  const over = overLimit(source);

  return (
    <details className="group/css border border-rule bg-background">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 text-small font-semibold [&::-webkit-details-marker]:hidden">
        Advanced: custom CSS
        <span className="text-caption font-normal text-slate">
          {!allowed ? "Off for now" : !enabled ? "Off" : saved.css ? "On" : ""}
        </span>
      </summary>
      <div className="flex flex-col gap-5 border-t border-rule p-3 sm:p-4">
        <p className="text-small text-slate">
          For people who write CSS. It styles your public site, your private links and this preview, and nothing else.
          It can&apos;t load anything from other websites, run scripts, or change your business card. Your résumé PDF is
          not affected.
        </p>

        {!allowed && (
          <p className="border border-rule bg-mist px-3 py-2 text-small" role="status">
            Custom CSS is turned off for all sites for now. Your text is kept and you can keep editing it.
          </p>
        )}

        <div className="flex items-center justify-between gap-4">
          <label htmlFor={`${id}-on`} className="text-small font-semibold">
            Use my CSS on my site
          </label>
          <Switch id={`${id}-on`} checked={enabled} onCheckedChange={switchOn} />
        </div>
        {switchError && (
          <p className="text-small text-danger" role="alert">
            {switchError}
          </p>
        )}

        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-css`} className="text-small font-semibold">
            Your CSS
          </label>
          <Textarea
            id={`${id}-css`}
            ref={box}
            value={source}
            onChange={(e) => change(e.target.value, SAVE_DELAY_MS)}
            rows={12}
            wrap="off"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-describedby={`${id}-count`}
            aria-invalid={over || undefined}
            placeholder={'[data-part="heading"] {\n  letter-spacing: -0.02em;\n}'}
            className="min-h-48 overflow-x-auto font-mono text-small leading-relaxed md:text-small"
          />
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p id={`${id}-count`} className={cn("text-caption", over ? "font-semibold text-danger" : "text-slate")}>
              {usage(source)}
            </p>
            <p className="text-caption text-slate" role="status" aria-live="polite">
              {status === "saving" && "Saving…"}
              {status === "saved" && "Saved"}
            </p>
          </div>
          {refusal && (
            <p className="border border-danger/40 bg-danger/5 px-3 py-2 text-small text-danger" role="alert">
              {refusal}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={file}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              tabIndex={-1}
              aria-label="Choose an image to insert"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                e.target.value = "";
                if (picked) addImage(picked);
              }}
            />
            <Button variant="outline" size="sm" onClick={() => file.current?.click()}>
              <ImagePlusIcon data-icon="inline-start" aria-hidden />
              Insert my image
            </Button>
            <span className="text-caption text-slate">PNG, JPEG or WebP, up to 5 MB. Added where your cursor is.</span>
          </div>
          {uploadError && (
            <p className="text-small text-danger" role="alert">
              {uploadError}
            </p>
          )}
        </div>

        {saved.diagnostics.length > 0 && (
          <div className="flex flex-col gap-2">
            <h4 className="text-small font-semibold">Left out of your site</h4>
            <ul className="flex flex-col border border-rule bg-card">
              {saved.diagnostics.map((d, i) => (
                <li
                  key={i}
                  className="flex flex-col gap-0.5 border-b border-rule px-3 py-2 text-small last:border-b-0 sm:flex-row sm:gap-3"
                >
                  <span className="shrink-0 font-semibold">Line {d.line}</span>
                  <span>
                    <code className="font-mono">{d.item}</code>: {d.reason}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-4">
            <label htmlFor={`${id}-off`} className="text-small font-semibold">
              Preview without my CSS
            </label>
            <Switch id={`${id}-off`} checked={previewOff} onCheckedChange={setPreviewOff} />
          </div>
          <p className="text-caption text-slate">
            Anyone can see your site this way by adding <code className="font-mono whitespace-nowrap">?css=off</code> to
            its address.{" "}
            <a href={siteHref} target="_blank" rel="noreferrer" className="font-semibold text-ink underline">
              Open my site without custom CSS
            </a>
          </p>
        </div>

        <details className="border border-rule bg-card">
          <summary className="flex min-h-11 cursor-pointer list-none items-center px-3 py-2 text-small font-semibold [&::-webkit-details-marker]:hidden">
            What you can style
          </summary>
          <div className="flex flex-col gap-4 border-t border-rule p-3 text-small">
            <p className="text-slate">
              These names keep working when Corpfolio updates. Your CSS sits in its own layer, so it wins over the theme
              without <code className="font-mono">!important</code>.
            </p>
            <dl className="flex flex-col gap-1.5">
              {SITE_HOOKS.selectors.map((h) => (
                <div key={h.selector} className="flex flex-col sm:flex-row sm:gap-3">
                  <dt className="shrink-0 font-mono sm:w-60">{h.selector}</dt>
                  <dd className="text-slate">{h.matches}</dd>
                </div>
              ))}
            </dl>
            <p className="text-slate">Set these variables on :scope to change the theme&apos;s own values.</p>
            <dl className="flex flex-col gap-1.5">
              {SITE_HOOKS.variables.map((v) => (
                <div key={v.name} className="flex flex-col sm:flex-row sm:gap-3">
                  <dt className="shrink-0 font-mono sm:w-60">{v.name}</dt>
                  <dd className="text-slate">{v.meaning}</dd>
                </div>
              ))}
            </dl>
          </div>
        </details>
      </div>
    </details>
  );
}
