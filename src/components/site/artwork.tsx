import { ARTWORKS, keysOf, type ArtworkKey, type Surface } from "@/lib/profile/site-options";
import { cn } from "@/lib/utils";
import type { SiteContext } from "./types";

/** Which set of pictures a background needs: sculptures lit out of the dark, or standing on a pale floor. */
export type Tone = "dark" | "pale";

const LAMPS = ["key", "fill"] as const;
/** Sculptures wider than their picture. Their sides fade out instead of ending in a line. */
const WIDER: readonly ArtworkKey[] = ["fins", "field"];
/** Sculptures with a movement to play as the page is scrolled (scripts/art/move.mjs). The rest only drift. */
export const MOVING: readonly ArtworkKey[] = ["stack"];
const picture = (art: ArtworkKey, tone: Tone, lamp: string, width: 800 | 1600) =>
  `/art/${art}-${tone}-${lamp}-${width}.webp`;

/** The same picture for the other tone, for the editor's preview when the owner changes colours. */
export const inTone = (address: string, tone: Tone) => address.replaceAll(/-(dark|pale)-/g, `-${tone}-`);

/**
 * A sculpture lit by two lamps, one in the text colour and one in the accent. Each lamp is a grey picture of the
 * light it throws; site.css colours them and adds them up over the background. It says nothing a reader needs.
 */
export function Artwork({
  art,
  tone,
  eager = false,
  moves = false,
  sizes,
  className,
}: {
  art: ArtworkKey;
  tone: Tone;
  eager?: boolean;
  /** Whether StageMoves plays its movement here. */
  moves?: boolean;
  sizes: string;
  className?: string;
}) {
  return (
    <div
      data-part="art"
      data-tone={tone}
      data-moves={moves ? "" : undefined}
      data-fades={WIDER.includes(art) ? "" : undefined}
      aria-hidden
      className={cn("site-art", className)}
    >
      {LAMPS.map((lamp) => (
        <div key={lamp} data-lamp={lamp} className="site-lamp">
          {/* Fixed files in public/art, already in the two sizes they are drawn at. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={picture(art, tone, lamp, 1600)}
            srcSet={`${picture(art, tone, lamp, 800)} 800w, ${picture(art, tone, lamp, 1600)} 1600w`}
            sizes={sizes}
            alt=""
            width={1600}
            height={1600}
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "high" : undefined}
            decoding="async"
          />
        </div>
      ))}
    </div>
  );
}

/** A cover for a project that has no picture: another sculpture, on another of the site's own colours. */
export type Cover = { art: ArtworkKey; surface: Exclude<Surface, "plain" | "image" | "art">; tone: Tone };

const COVER_SURFACES: Cover["surface"][] = ["accent", "invert", "tint"];

/** The cover for the project in this place, or null on a site that wears no sculpture. */
export function coverFor({ art }: SiteContext, place: number): Cover | null {
  if (!art) return null;
  const all = keysOf(ARTWORKS);
  const surface = COVER_SURFACES[place % COVER_SURFACES.length]!;
  return { art: all[(all.indexOf(art.key) + 1 + place) % all.length]!, surface, tone: art.tones[surface] };
}
