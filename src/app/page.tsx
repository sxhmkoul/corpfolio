import Link from "next/link";
import { displayHost } from "@/lib/config";
import { newsreader } from "@/lib/fonts";
import { LiveCard } from "./live-card";

export default function Home() {
  const host = displayHost();

  return (
    <div className={`overflow-x-clip ${newsreader.variable}`}>
      <header className="app-bar sticky top-0 z-20">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="text-title font-extrabold tracking-[-0.02em] text-white">
            Corpfolio
          </Link>
          <nav className="flex items-center gap-1 text-small">
            <Link
              href="/demo/minimal"
              className="px-3 py-2 font-semibold text-on-ink-muted transition-colors hover:text-white"
            >
              Example
            </Link>
            <Link
              href="/login"
              className="bg-white px-4 py-2 font-semibold text-ink transition-colors hover:bg-white/85"
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-10 pb-24 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
          <div>
            <h1 className="max-w-[15ch] text-display font-extrabold sm:text-hero">
              One link for your work, wherever it takes you.
            </h1>
            <p className="mt-7 max-w-[34rem] text-lead leading-[1.55] text-graphite">
              Fill in your profile once. Get a page at a short link, a matching PDF résumé, and a card people scan with
              any phone camera. For job seekers and freelancers.
            </p>
            <p className="mt-5 text-body text-slate">Free. No app for you or the people you send it to.</p>
          </div>
          <LiveCard host={host} />
        </section>

        <section className="border-y border-rule bg-card">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <h2 className="max-w-[22ch] text-headline font-extrabold sm:text-display">
              Fill it in once. Send it three ways.
            </h2>
            <div className="mt-12 grid gap-12 md:grid-cols-3 md:gap-10">
              <Output
                title="A page at a short link"
                body={`${host}/your-name opens fast on any phone, with the key facts at the top. Send it to recruiters, or put it in your bio.`}
              >
                <PagePreview />
              </Output>
              <Output
                title="A PDF résumé, always free"
                body="Made from the same profile, so your page and your résumé never disagree. Hiring software can read it. You never pay to download it."
              >
                <PdfPreview />
              </Output>
              <Output
                title="A card for events"
                body="Show a QR code on your phone. They scan it, see your page, and save you to their contacts in one tap."
              >
                <QrPreview />
              </Output>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-14 px-5 py-24 sm:px-8 lg:grid-cols-2">
          <div>
            <h2 className="text-headline font-extrabold sm:text-display">Know when they&apos;ve looked.</h2>
            <p className="mt-5 max-w-[32rem] text-lead leading-[1.6] text-graphite">
              Make a private link for each recruiter or client. You&apos;ll see when it&apos;s opened, and you can turn
              it off whenever you like. We record only the time. Nothing about the reader.
            </p>
            <p className="mt-4 max-w-[32rem] text-lead leading-[1.6] text-graphite">
              Private links can also show work under NDA, to that one reader, without a password for them to type.
            </p>
          </div>
          <ul
            className="self-center rounded-xl border border-rule bg-card px-5 text-body"
            aria-label="Example private links"
          >
            <LinkExample label="Priya at Razorpay, Senior PM" status="Opened 2 times, last 3 h ago" opened />
            <LinkExample label="Acme redesign pitch" status="Opened yesterday" opened />
            <LinkExample label="Meetup on Saturday" status="Not opened yet" />
          </ul>
        </section>

        <section className="bg-ink text-on-ink">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_1.3fr]">
            <div>
              <h2 className="text-headline font-extrabold text-white sm:text-display">Your link outlives us.</h2>
              <p className="mt-5 max-w-[28rem] text-lead leading-[1.6] text-on-ink-muted">
                Read.cv, Polywork and Bento all shut down between 2025 and 2026, and the links people had shared stopped
                working. We&apos;ve built Corpfolio so that can&apos;t happen to you.
              </p>
            </div>
            <ul className="space-y-6 text-body leading-[1.55]">
              <PromiseItem title="Readers never log in.">
                No sign-up, no app and no password to see your page.
              </PromiseItem>
              <PromiseItem title="Your résumé is always free.">
                Download it as often as you like. We will never charge for your own file.
              </PromiseItem>
              <PromiseItem title="You can leave at any time.">
                Export everything with one click, in a format any developer can read.
              </PromiseItem>
              <PromiseItem title="Page, PDF and card always agree.">
                They come from one profile, so they can&apos;t drift apart.
              </PromiseItem>
              <PromiseItem title="Fair billing, if we ever charge.">
                A reminder before renewal, and cancelling takes one tap.
              </PromiseItem>
            </ul>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:px-8 md:grid-cols-2">
          <Audience
            title="Looking for a role"
            points={[
              "Put your three best numbers where recruiters look first.",
              "Keep a former employer's name private and describe it instead.",
              "Send a PDF they can load into their hiring system, and a link that shows the rest.",
            ]}
          />
          <Audience
            title="Taking clients"
            points={[
              "Show services, starting prices and how long the work takes.",
              "Lead with case studies: the problem, what you did and the result.",
              "Use your page alongside Upwork or Fiverr, for the clients you meet directly.",
            ]}
          />
        </section>

        <section className="border-t border-rule">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-20 sm:px-8 md:flex-row md:items-center md:justify-between">
            <h2 className="max-w-[20ch] text-headline font-extrabold sm:text-display">
              Your next recruiter or client is one link away.
            </h2>
            <div className="flex gap-3">
              <Link
                href="/login"
                className="rounded-md bg-postbox px-6 py-3.5 text-body font-semibold text-white hover:bg-postbox-dark"
              >
                Create your profile
              </Link>
              <Link
                href="/demo/studio"
                className="rounded-md border border-rule bg-card px-6 py-3.5 text-body font-semibold hover:border-ink"
              >
                See an example
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-5 py-8 text-small text-slate sm:px-8">
          <span>Corpfolio</span>
          <span>Your data is yours. Export it any time.</span>
        </div>
      </footer>
    </div>
  );
}

function Output({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex h-48 items-end" aria-hidden>
        {children}
      </div>
      <h3 className="mt-6 text-title font-bold">{title}</h3>
      <p className="mt-2 text-body leading-[1.6] text-graphite">{body}</p>
    </div>
  );
}

function PagePreview() {
  return (
    <div className="h-full w-[9.5rem] rounded-t-[1.4rem] border-x-[6px] border-t-[6px] border-ink bg-mist px-3 pt-5 [font-family:var(--font-minimal)]">
      <p className="text-small leading-tight font-semibold">Ananya Rao</p>
      <p className="mt-1 text-caption leading-snug text-slate">Product designer, fintech</p>
      <p className="mt-3 text-caption leading-snug font-bold">38%</p>
      <div className="mt-1 h-1 w-4/5 rounded bg-rule" />
      <p className="mt-2 text-caption leading-snug font-bold">2.1M</p>
      <div className="mt-1 h-1 w-3/5 rounded bg-rule" />
      <div className="mt-3 flex flex-col gap-1">
        <div className="h-1 w-full rounded bg-rule" />
        <div className="h-1 w-4/5 rounded bg-rule" />
        <div className="h-1 w-11/12 rounded bg-rule" />
      </div>
    </div>
  );
}

function PdfPreview() {
  return (
    <div className="h-full w-[8.5rem] rotate-[2deg] border border-rule-strong bg-card px-3.5 pt-4">
      <p className="text-caption font-bold">Ananya Rao</p>
      <div className="mt-1 h-[3px] w-3/4 bg-rule" />
      <div className="mt-3 h-[3px] w-1/2 bg-ink" />
      <div className="mt-1.5 flex flex-col gap-1">
        {[100, 92, 96, 70, 88, 94].map((w, i) => (
          <div key={i} className="h-[3px] bg-rule" style={{ width: `${w}%` }} />
        ))}
      </div>
      <div className="mt-3 h-[3px] w-1/2 bg-ink" />
      <div className="mt-1.5 flex flex-col gap-1">
        {[90, 98, 76].map((w, i) => (
          <div key={i} className="h-[3px] bg-rule" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}

function QrPreview() {
  // A stylised QR-like grid, for illustration only.
  const cells = "1110111010110101110111010100001001011101110101101111100010110010110111010111".split("");
  return (
    <div className="mb-2 grid w-40 grid-cols-[repeat(9,1fr)] gap-[3px] rounded-lg border border-rule bg-card p-3">
      {cells.slice(0, 81).map((c, i) => (
        <span key={i} className={`aspect-square ${c === "1" ? "bg-ink" : ""}`} />
      ))}
    </div>
  );
}

function LinkExample({ label, status, opened }: { label: string; status: string; opened?: boolean }) {
  return (
    <li className="flex items-center justify-between gap-4 border-b border-rule py-4 last:border-b-0">
      <span className="font-semibold">{label}</span>
      <span className="flex shrink-0 items-center gap-2 text-small text-slate">
        {opened && <span aria-hidden className="h-2.5 w-2.5 bg-signal" />}
        {status}
      </span>
    </li>
  );
}

function PromiseItem({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li>
      <span className="font-semibold text-white">{title}</span> <span className="text-on-ink-muted">{children}</span>
    </li>
  );
}

function Audience({ title, points }: { title: string; points: string[] }) {
  return (
    <div>
      <h2 className="text-headline font-extrabold">{title}</h2>
      <ul className="mt-5 space-y-3 text-body leading-[1.55] text-graphite">
        {points.map((p) => (
          <li key={p} className="flex gap-3">
            <span aria-hidden className="mt-[0.6rem] h-1.5 w-1.5 shrink-0 bg-postbox" />
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
}
