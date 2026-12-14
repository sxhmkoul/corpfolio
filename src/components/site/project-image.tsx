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
}: {
  src: string;
  alt: string;
  fallback: ReactNode;
  top?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return (
    // Stored images and older pasted addresses on any host: next/image would need every host allow-listed.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn("size-full object-cover", top && "object-top")}
    />
  );
}
