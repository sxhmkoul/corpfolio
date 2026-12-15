import Link from "next/link";
import { formatDate } from "@/lib/profile/format";
import type { SiteContext } from "../types";
import { muted } from "../ui";

/** Always present: when the page was last updated, and where it was made. */
export function SiteFooter({ ctx }: { ctx: SiteContext }) {
  return (
    <footer data-section="footer" className="border-t border-(--site-rule)">
      <div
        className={`mx-auto flex max-w-(--site-max) flex-wrap justify-between gap-x-6 gap-y-2 px-5 py-8 text-[0.9rem] sm:px-8 ${muted}`}
      >
        <p>Last updated {formatDate(ctx.updatedAt)}</p>
        <p>
          Made with{" "}
          <Link href="/" className="underline underline-offset-4 hover:text-(--site-ink)">
            Corpfolio
          </Link>
        </p>
      </div>
    </footer>
  );
}
