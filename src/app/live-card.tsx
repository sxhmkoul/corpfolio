"use client";

import QRCode from "qrcode";
import { QR_COLORS } from "@/lib/qr";
import { useEffect, useId, useState } from "react";
import { BusinessCard } from "@/components/business-card";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function slugify(name: string) {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 30) || "your-name"
  );
}

/** The hero: type your name and watch your card, link and QR code appear. */
export function LiveCard({ host }: { host: string }) {
  const [name, setName] = useState("");
  const [qr, setQr] = useState("");
  const id = useId();
  const slug = slugify(name);
  const url = `${host}/${slug}`;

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
    <div className="w-full">
      <div className="mx-auto max-w-[30rem]">
        <BusinessCard
          cardClassName="-rotate-[1.5deg] transition-transform duration-300 ease-out-quint hover:rotate-0 focus-visible:rotate-0 motion-reduce:transition-none"
          size="lg"
          name={name || "Your name"}
          placeholder={!name}
          headline="Open to new roles and clients"
          host={url}
          qrSvg={qr}
          details={["you@example.com", "Your city", "Your portfolio, GitHub or LinkedIn"]}
        />
      </div>

      <form action="/login" className="mx-auto mt-8 flex max-w-[30rem] flex-col gap-2 sm:flex-row">
        <label htmlFor={id} className="sr-only">
          Your name
        </label>
        <Input
          id={id}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Type your name"
          autoComplete="name"
          className="h-12 flex-1 px-4"
        />
        <button className={buttonVariants({ size: "lg" })}>Claim this link</button>
      </form>
    </div>
  );
}
