import type { StoredSite } from "@/lib/profile/previous";

/**
 * The latest look or design chosen in the library, for the editor. Next keeps visited editors alive behind
 * other pages, still holding the page as it was; without this their next save would put the old design back.
 * Each editor remembers the last change it has seen, since more than one can be kept.
 */
export type LibraryChange = StoredSite & { id: number };

let latest: LibraryChange | null = null;

export function leaveLibraryChange({ look, site }: StoredSite) {
  latest = { look, site, id: (latest?.id ?? 0) + 1 };
}

export const latestLibraryChange = () => latest;
