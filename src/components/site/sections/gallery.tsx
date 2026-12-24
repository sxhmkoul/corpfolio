import { mediaUrl } from "@/lib/media/url";
import { GalleryView } from "../gallery-view";
import { shapeOf } from "../picture-shape";
import type { SectionProps } from "../types";

/**
 * grid: every picture cropped to one size. mosaic: rows filled edge to edge with whole pictures. rail: one row
 * to scroll sideways. Each picture opens full size.
 */
export function Gallery({ ctx, layout }: SectionProps) {
  const items = ctx.profile.data.gallery
    .filter((g) => g.imageKey)
    .map((g) => ({ id: g.id, src: mediaUrl(g.imageKey), caption: g.caption, shape: shapeOf(g) }));
  return <GalleryView items={items} layout={layout} />;
}
