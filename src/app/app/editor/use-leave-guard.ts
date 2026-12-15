"use client";

import { useEffect } from "react";

/** Asks the browser to confirm leaving the page while `active`: something typed or picked hasn't reached the server. */
export function useLeaveGuard(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [active]);
}
