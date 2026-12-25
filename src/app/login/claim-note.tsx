"use client";

import { useClaim } from "@/lib/client/claim";
import { usernameFrom } from "@/lib/profile/username";

/** Reminds someone who typed their name on the landing page which link they came for. */
export function ClaimNote({ host }: { host: string }) {
  const link = usernameFrom(useClaim());
  if (!link) return null;
  return (
    <p className="mt-6 border border-rule bg-card px-4 py-3 text-small">
      Next, you choose your link. We&apos;ll suggest{" "}
      <strong className="font-semibold break-words">
        {host}/{link}
      </strong>
      .
    </p>
  );
}
