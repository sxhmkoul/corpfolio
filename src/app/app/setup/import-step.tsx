"use client";

import { FileTextIcon, LoaderCircleIcon } from "lucide-react";
import { useEffect, useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { clearClaim } from "@/lib/client/claim";
import { MAX_PDF_BYTES, PDF_TOO_BIG } from "@/lib/import/schema";
import { finishImportStep, importResume } from "../actions";
import { SetupSteps } from "./steps";

/** Step two: fill the profile from a résumé or LinkedIn PDF, or skip and type it later. */
export function ImportStep({ available }: { available: boolean }) {
  const inputId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [empty, setEmpty] = useState(false);
  const [importing, startImport] = useTransition();
  const [leaving, startLeave] = useTransition();

  // The link is chosen, so the name kept from the landing page has done its job.
  useEffect(clearClaim, []);

  const runImport = () =>
    startImport(async () => {
      if (!file) return;
      setError(null);
      const form = new FormData();
      form.set("file", file);
      const res = await importResume(form);
      if (!res.ok) return setError(res.error);
      // Nothing usable found (AE4): say so and let the owner carry on by hand.
      if (res.value.filled.length === 0) return setEmpty(true);
      await finishImportStep();
    });
  const next = () => startLeave(() => finishImportStep());

  return (
    <main className="mx-auto max-w-xl px-5 py-12 sm:py-16">
      <SetupSteps current={2} />
      <h1 className="mt-6 text-display font-extrabold">Start from your résumé</h1>
      <p className="mt-3 text-lead text-slate">
        Upload your résumé, or the PDF LinkedIn makes from your profile (More, then Save to PDF). We fill in your
        experience, education and skills, and you check everything before anything is public.
      </p>

      {available ? (
        <div className="mt-10 flex flex-col gap-5">
          <p id={`${inputId}-notice`} className="border border-rule bg-card px-4 py-3 text-small">
            Your PDF is read by Claude, an AI service from Anthropic, to find your details. Corpfolio keeps the details
            it finds, not the file.
          </p>
          <div>
            <label htmlFor={inputId} className="text-small font-semibold">
              Résumé or LinkedIn PDF
            </label>
            <input
              id={inputId}
              type="file"
              accept="application/pdf,.pdf"
              aria-describedby={`${inputId}-notice ${inputId}-hint`}
              onChange={(e) => {
                const chosen = e.target.files?.[0] ?? null;
                const tooBig = chosen !== null && chosen.size > MAX_PDF_BYTES;
                setFile(tooBig ? null : chosen);
                setError(tooBig ? PDF_TOO_BIG : null);
                setEmpty(false);
              }}
              className="mt-1.5 block w-full border border-input bg-card text-body file:mr-3 file:border-0 file:border-r file:border-input file:bg-mist file:px-3 file:py-2 file:text-small file:font-semibold"
            />
            <p id={`${inputId}-hint`} className="mt-1.5 text-caption text-slate">
              A PDF up to 4 MB.
            </p>
          </div>

          {error && (
            <p role="alert" className="border border-danger-edge bg-danger-wash px-3 py-2.5 text-small text-danger">
              {error}
            </p>
          )}
          {empty && (
            <p role="status" className="border border-rule bg-card px-3 py-2.5 text-small">
              We couldn&apos;t find any details in that PDF. Continue and fill them in yourself; it takes a few minutes.
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            {empty ? (
              <Button size="lg" onClick={next} disabled={leaving}>
                Continue
              </Button>
            ) : (
              <Button size="lg" onClick={runImport} disabled={!file || importing || leaving}>
                {importing ? (
                  <>
                    <LoaderCircleIcon className="animate-spin" data-icon="inline-start" aria-hidden />
                    Reading your PDF…
                  </>
                ) : (
                  <>
                    <FileTextIcon data-icon="inline-start" aria-hidden />
                    Import PDF
                  </>
                )}
              </Button>
            )}
            <Button size="lg" variant="outline" onClick={next} disabled={importing || leaving}>
              Skip, I&apos;ll type it in
            </Button>
          </div>
          {importing && (
            <p role="status" className="text-caption text-slate">
              This can take up to a minute.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-10 flex flex-col gap-5">
          <p className="border border-rule bg-card px-4 py-3 text-small">
            Import from PDF isn&apos;t set up on this server, so you&apos;ll type your details in. It takes a few
            minutes.
          </p>
          <Button size="lg" onClick={next} disabled={leaving} className="sm:self-start">
            Continue
          </Button>
        </div>
      )}
    </main>
  );
}
