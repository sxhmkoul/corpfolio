import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";

/** Full-page message for not-found and error states: what happened, then one way forward. */
export function StatusPage({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col justify-center px-6 py-16">
      <Link href="/" className="mb-12 text-lead font-bold text-ink">
        Corpfolio
      </Link>
      <h1 className="text-display font-extrabold text-balance">{title}</h1>
      <div className="mt-4 text-lead text-slate">{children}</div>
      {action !== null && (
        <div className="mt-10 flex flex-wrap gap-3">
          {action ?? (
            <Link href="/" className={buttonVariants({ size: "lg" })}>
              Go to Corpfolio
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
