"use client";

import QRCode from "qrcode";
import { createContext, useContext, useEffect, useId, useState, type ReactNode } from "react";
import { BusinessCard } from "@/components/business-card";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { keepClaim } from "@/lib/client/claim";
import { usernameFrom } from "@/lib/profile/username";
import { QR_COLORS } from "@/lib/qr";
import { cn } from "@/lib/utils";

const HEADLINE = "Open to new roles and clients";

type Person = { typed: string; setTyped: (name: string) => void; name: string; url: string; qr: string };
const PersonContext = createContext<Person | null>(null);
const usePerson = () => useContext(PersonContext)!;

/** The visitor's name, typed once at the top and printed on everything the page shows them. */
export function PersonProvider({ host, children }: { host: string; children: ReactNode }) {
  const [typed, setTyped] = useState("");
  const type = (name: string) => {
    setTyped(name);
    keepClaim(name); // so signing in and choosing a link starts from it
  };
  const [qr, setQr] = useState("");
  const url = `${host}/${usernameFrom(typed) || "your-name"}`;

  useEffect(() => {
    let cancelled = false;
    QRCode.toString(`https://${url}`, { type: "svg", margin: 0, color: QR_COLORS })
      .then((svg) => !cancelled && setQr(svg))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [url]);

  return (
    <PersonContext value={{ typed, setTyped: type, name: typed.trim() || "Your name", url, qr }}>
      {children}
    </PersonContext>
  );
}

function Card({ size, className }: { size?: "md" | "lg"; className?: string }) {
  const { typed, name, url, qr } = usePerson();
  return (
    <BusinessCard
      cardClassName={cn(
        "transition-transform duration-300 ease-out-quint hover:rotate-0 focus-visible:rotate-0 motion-reduce:transition-none",
        className,
      )}
      size={size}
      name={name}
      placeholder={!typed.trim()}
      headline={HEADLINE}
      host={url}
      qrSvg={qr}
      details={["you@example.com", "Your city", "Your portfolio, GitHub or LinkedIn"]}
    />
  );
}

/** The hero: type your name and watch your card, link and QR code appear. */
export function LiveCard() {
  const { typed, setTyped } = usePerson();
  const id = useId();
  return (
    <div className="w-full">
      <div className="mx-auto max-w-[30rem]">
        <Card size="lg" className="-rotate-[1.5deg]" />
      </div>
      <form action="/login" className="mx-auto mt-8 flex max-w-[30rem] flex-col gap-2 sm:flex-row">
        <label htmlFor={id} className="sr-only">
          Your name
        </label>
        <Input
          id={id}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Type your name"
          autoComplete="name"
          className="h-12 shrink-0 px-4 sm:w-auto sm:flex-1"
        />
        <button className={buttonVariants({ size: "xl" })}>Claim this link</button>
      </form>
    </div>
  );
}

/** The same card again beside the last call to action. */
export function ClosingCard() {
  return (
    <div className="mx-auto w-full max-w-[24rem]">
      <Card className="rotate-[1.5deg]" />
    </div>
  );
}

const sheet = "w-[17rem] max-w-full border border-b-0 border-rule-strong bg-white shadow-card";

/** The top of a page at the visitor's link: their card, then their work. */
export function PageSheet() {
  const { name, url, qr } = usePerson();
  return (
    <div className={sheet}>
      <p className="truncate bg-ink px-4 py-2.5 text-caption font-semibold text-white">{url}</p>
      <div className="p-4">
        <div className="flex aspect-[1.75/1] flex-col justify-between border border-rule p-4 shadow-card">
          <div>
            <p className="line-clamp-2 text-title leading-[1.05] font-extrabold tracking-[-0.03em] break-words">
              {name}
            </p>
            <p className="mt-1 text-caption text-slate">{HEADLINE}</p>
          </div>
          <Qr svg={qr} className="size-10 self-end" />
        </div>
        <p className="mt-5 text-lead font-extrabold tracking-[-0.02em]">Work</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small file that ships with the app */}
        <img
          src="/samples/dashboard-after.webp"
          alt=""
          loading="lazy"
          decoding="async"
          className="mt-2 aspect-[16/10] w-full border border-rule object-cover object-top"
        />
      </div>
    </div>
  );
}

/** The top of the PDF résumé, set the way the real file is. */
export function ResumeSheet() {
  const { name, url } = usePerson();
  return (
    <div className={cn(sheet, "px-6 pt-7 font-[Helvetica,Arial,sans-serif] text-[0.6875rem] leading-[1.5]")}>
      <p className="line-clamp-2 text-[1.25rem] leading-[1.1] font-bold break-words">{name}</p>
      <p className="mt-1 text-[0.8125rem]">{HEADLINE}</p>
      <p className="mt-1.5 truncate text-slate">you@example.com, {url}</p>
      <p className="mt-4 border-b border-ink pb-1 text-[0.8125rem] font-bold">Experience</p>
      <p className="mt-2 font-bold">Lead product designer, Northwind Pay</p>
      <p className="text-slate">2022 to now, Bengaluru</p>
      <ul className="mt-1.5 flex list-disc flex-col gap-1 pl-3.5">
        <li>Redesigned merchant checkout; failed payments fell 38% in two quarters.</li>
        <li>Built the design system now used by 4 product teams.</li>
      </ul>
      <p className="mt-3 font-bold">Senior product designer, Ledgerline</p>
      <p className="text-slate">2019 to 2022, Pune</p>
      <ul className="mt-1.5 list-disc pb-4 pl-3.5">
        <li>Owned onboarding for SME accounting; activation rose from 41% to 63%.</li>
      </ul>
    </div>
  );
}

/** The card with its code large enough to scan from the page. It really leads to the link above it. */
export function ScanCard() {
  const { name, url, qr } = usePerson();
  return (
    <div className="flex aspect-[1.75/1] w-full max-w-[21rem] items-center gap-5 bg-ink p-5 text-white shadow-card md:self-end">
      <Qr svg={qr} className="size-28 shrink-0 bg-white p-2.5 min-[360px]:size-32" />
      <div className="min-w-0">
        <p className="line-clamp-3 text-lead leading-[1.1] font-extrabold tracking-[-0.02em] break-words">{name}</p>
        <p className="mt-1.5 text-caption break-words text-on-ink-muted">{url}</p>
      </div>
    </div>
  );
}

function Qr({ svg, className }: { svg: string; className: string }) {
  return (
    <div
      className={cn("[&_svg]:block [&_svg]:size-full", className)}
      dangerouslySetInnerHTML={{ __html: svg }} // drawn here from the link, never from a visitor's markup
    />
  );
}
