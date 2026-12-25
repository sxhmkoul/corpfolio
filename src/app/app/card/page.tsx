import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { QR_COLORS } from "@/lib/qr";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { displayHost, siteUrl } from "@/lib/config";
import { cardDetails } from "@/lib/profile/format";
import { store } from "@/lib/store";
import { DownloadIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ShareLink } from "@/components/share-link";
import { PublishNow } from "./publish-now";
import { CardDesigner } from "./card-designer";
import { CardSkeleton } from "../skeletons";
import { group, groupPad } from "@/components/ui/group";

export const metadata = { title: "Card · Corpfolio" };

export default function CardPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 pt-8 pb-20 sm:px-6">
      <h1 className="text-display font-extrabold">Your card</h1>
      <p className="mt-2 max-w-[40rem] text-body text-slate">
        At an event, show this screen and let people scan it. It opens your page in any phone&apos;s camera or browser.
        Nobody needs an app.
      </p>
      <Suspense fallback={<CardSkeleton />}>
        <Card />
      </Suspense>
    </main>
  );
}

async function Card() {
  const user = await requireUser();
  const p = await store.getProfileByUser(user.id);
  if (!p) redirect("/app");

  const url = `${siteUrl()}/${p.username}`;
  const qrSvg = await QRCode.toString(url, {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: QR_COLORS,
  });
  const qrPng = await QRCode.toDataURL(url, {
    margin: 2,
    width: 1024,
    errorCorrectionLevel: "M",
    color: QR_COLORS,
  });
  const b = p.data.basics;

  const download = buttonVariants({ variant: "outline" });

  return (
    <div className="mt-8 grid items-start gap-10 md:grid-cols-[minmax(0,28rem)_1fr]">
      <CardDesigner
        initial={p.data.card}
        name={b.name || p.username}
        headline={b.headline}
        host={`${displayHost()}/${p.username}`}
        qrSvg={qrSvg}
        details={cardDetails(b)}
      />

      <div className="flex flex-col gap-4">
        {!p.published && (
          <div className="flex flex-col items-start gap-3 rounded-xl border border-signal-edge bg-signal-wash p-4 text-small sm:p-5">
            <p>
              Your public page is off, so this QR code leads to a &ldquo;not found&rdquo; page. Publish it, or share
              private links instead.
            </p>
            <PublishNow />
          </div>
        )}
        {p.published && (
          <section className={`${group} ${groupPad}`}>
            <h2 className="text-lead font-semibold">Send your link</h2>
            <p className="mt-1 text-small text-slate">
              This card is the picture people see with it in WhatsApp, LinkedIn or Slack.
            </p>
            <ShareLink url={url} title={b.name || p.username} className="mt-3" />
          </section>
        )}
        <section className={`${group} ${groupPad}`}>
          <h2 className="text-lead font-semibold">Download the QR code</h2>
          <p className="mt-1 text-small text-slate">For a printed card, a slide, or your email signature.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a download={`${p.username}-qr.png`} href={qrPng} className={download}>
              <DownloadIcon data-icon="inline-start" />
              PNG
            </a>
            <a
              download={`${p.username}-qr.svg`}
              href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}`}
              className={download}
            >
              <DownloadIcon data-icon="inline-start" />
              SVG
            </a>
          </div>
        </section>
        <section className={`${group} ${groupPad}`}>
          <h2 className="text-lead font-semibold">Contact card</h2>
          <p className="mt-1 text-small text-slate">
            Your page has a &ldquo;Save contact&rdquo; button that adds you to the reader&apos;s phone contacts in one
            tap. Check what it contains:
          </p>
          <a href="/app/contact.vcf" className={`${download} mt-3`}>
            <DownloadIcon data-icon="inline-start" />
            Download my contact card
          </a>
        </section>
        <section className={`${group} ${groupPad}`}>
          <h2 className="text-lead font-semibold">Your résumé</h2>
          <p className="mt-1 text-small text-slate">
            Made from the same profile, so it always matches your page. Free, as often as you like.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href="/app/resume.pdf?view=recruiter" className={download}>
              <DownloadIcon data-icon="inline-start" />
              Download PDF
            </a>
            <a href="/app/resume.pdf?view=recruiter&confidential=1" className={download}>
              <DownloadIcon data-icon="inline-start" />
              PDF with confidential work
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
