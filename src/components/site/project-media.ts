import { mediaUrl } from "@/lib/media/url";
import type { Project } from "@/lib/profile/schema";

/**
 * The image a project tile shows, in order: the owner's own upload, then the captured screenshot of a
 * live site. Null means the tile draws its title panel, which for a repository carries its description
 * and languages. An image address pasted before uploads existed is no longer shown: the site's security
 * policy only lets images load from Corpfolio, so the owner is asked to upload it instead.
 */
export function tileImage(p: Project): { src: string; source: "upload" | "screenshot" } | null {
  if (p.imageKey) return { src: mediaUrl(p.imageKey), source: "upload" };
  if (p.kind === "site" && p.shotKey) return { src: mediaUrl(p.shotKey), source: "screenshot" };
  return null;
}
