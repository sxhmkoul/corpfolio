import { mediaUrl } from "@/lib/media/url";
import { safeUrl } from "@/lib/profile/format";
import type { Project } from "@/lib/profile/schema";

/**
 * The image a project tile shows, in order: the owner's own upload, an image address pasted before
 * uploads existed, the captured screenshot of a live site. Null means the tile draws its title panel,
 * which for a repository carries its description and languages.
 */
export function tileImage(p: Project): { src: string; source: "upload" | "pasted" | "screenshot" } | null {
  if (p.imageKey) return { src: mediaUrl(p.imageKey), source: "upload" };
  const pasted = p.imageUrl ? safeUrl(p.imageUrl) : null;
  if (pasted) return { src: pasted, source: "pasted" };
  if (p.kind === "site" && p.shotKey) return { src: mediaUrl(p.shotKey), source: "screenshot" };
  return null;
}
