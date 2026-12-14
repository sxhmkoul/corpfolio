"use client";

import { useEffect } from "react";
import { StatusPage } from "@/components/status-page";
import { Button } from "@/components/ui/button";

export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <StatusPage
      title="This page didn't load"
      action={
        <Button size="lg" onClick={() => retry()}>
          Try again
        </Button>
      }
    >
      <p>Something went wrong on our side. Your data is safe. Try again in a moment.</p>
      {digest && <p className="mt-4 text-small text-fog">Reference: {digest}</p>}
    </StatusPage>
  );
}
