"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { usePreviewReplies, type PreviewBox } from "./use-preview-channel";

/** A page that loads but never says it is ready, such as the sign-in page, is shown after this long. */
const GIVE_UP_MS = 1500;

/**
 * The preview at four fifths of its size. Every save has a new address. The new page loads out of sight and
 * takes over once it is ready, so the preview never goes blank under the owner's hands.
 */
export function PreviewFrame({
  box,
  src,
  title,
  onLoad,
  className,
}: {
  box: PreviewBox;
  src: string;
  title: string;
  onLoad: () => void;
  className?: string;
}) {
  const [front, setFront] = useState(src);
  // A frame that was itself replaced while loading is no longer in the page, and stays out.
  const takeOver = (frame: HTMLIFrameElement) => {
    if (frame.isConnected) setFront(frame.getAttribute("src")!);
  };
  usePreviewReplies(box, (reply, frame) => {
    // Two frames, for the page to settle on what the editor sends it in answer.
    if (reply.kind === "ready") requestAnimationFrame(() => requestAnimationFrame(() => takeOver(frame)));
  });

  return (
    <div ref={box} className={cn("relative overflow-hidden", className)}>
      {[...new Set([front, src])].map((address) => (
        <iframe
          key={address}
          src={address}
          title={address === front ? title : "The next preview, loading"}
          inert={address !== front}
          onLoad={(e) => {
            const frame = e.currentTarget;
            onLoad();
            setTimeout(() => takeOver(frame), GIVE_UP_MS);
          }}
          className={cn(
            "absolute top-0 left-0 h-[125%] w-[125%] origin-top-left scale-[0.8]",
            address !== front && "opacity-0",
          )}
        />
      ))}
    </div>
  );
}
