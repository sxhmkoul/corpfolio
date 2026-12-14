"use client";

import { useState, type ReactNode } from "react";

/**
 * A project image that falls back to its title panel when the address is
 * broken or the host refuses it, instead of showing a broken-image icon.
 */
export function ProjectImage({ src, alt, fallback }: { src: string; alt: string; fallback: ReactNode }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return (
    // Owner-supplied URLs on any host: next/image would need every domain allow-listed.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
}
