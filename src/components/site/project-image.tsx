"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * An image that falls back to its title panel when the address is broken or the host refuses it,
 * instead of showing a broken-image icon. Screenshots are pinned to the top, where a page starts.
 */
export function ProjectImage({
  src,
  alt,
  fallback,
  top = false,
  eager = false,
}: {
  src: string;
  alt: string;
  fallback: ReactNode;
  top?: boolean;
  /** Set for a picture at the top of the page, which should not wait for the reader to scroll. */
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return (
    // Stored images, served from /media or Supabase Storage; next/image would only add another hop.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn("size-full object-cover", top && "object-top")}
    />
  );
}
