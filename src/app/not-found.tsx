import type { Metadata } from "next";
import Link from "next/link";
import { StatusPage } from "@/components/status-page";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found · Corpfolio", robots: { index: false } };

export default function NotFound() {
  return (
    <StatusPage
      title="There's no page here"
      action={
        <>
          <Link href="/" className={buttonVariants({ size: "lg" })}>
            Make your own profile
          </Link>
          <Link href="/demo/monument" className={buttonVariants({ size: "lg", variant: "outline" })}>
            See an example
          </Link>
        </>
      }
    >
      <p>
        Check the link for typos. If someone sent it to you, it may have changed: they can rename their link or take
        their page down at any time.
      </p>
    </StatusPage>
  );
}
