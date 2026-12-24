"use client";

import { RotateCcwIcon } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { cn } from "@/lib/utils";
import { cardLook } from "@/lib/card-look";
import { newsreader, plexCondensed } from "@/lib/fonts";
import { cardStyleSchema, type CardStyle } from "@/lib/profile/schema";

/** How far the card leans toward the pointer, in degrees, at its edges. */
const MAX_TILT = 9;

/** Movement before a press becomes a drag, so a tap with a wobbly finger is still a tap. */
const DRAG_SLOP = 10;

type Spring = { stiffness: number; damping: number };

/**
 * Apple's designer-facing spring parameters, as physics at mass 1. dampingRatio 1 settles
 * without overshoot; below 1 it overshoots. response is roughly how fast it gets there, in
 * seconds (not a duration: a spring has none).
 */
function spring(dampingRatio: number, response: number): Spring {
  return { stiffness: ((2 * Math.PI) / response) ** 2, damping: (4 * Math.PI * dampingRatio) / response };
}

/** Following the pointer: critically damped, never wobbles. */
const FOLLOW = spring(1, 0.35);
/** A tap or a key turns it over: no momentum went in, so none comes out as bounce. */
const TURN = spring(1, 0.45);
/** Let go after a drag: the hand gave it momentum, so it may overshoot a little (Apple's rotation spring). */
const THROW = spring(0.8, 0.4);

/**
 * Apple's momentum projection (Designing Fluid Interfaces, WWDC 2018): where a flick
 * would come to rest if it decelerated like a scroll view.
 */
const project = (velocity: number, rate = 0.99) => ((velocity / 1000) * rate) / (1 - rate);

/** 0 or 180 at rest; true when the back is showing. */
const showsBack = (deg: number) => Math.round((((deg % 360) + 360) % 360) / 180) % 2 === 1;

type Axis = { value: number; velocity: number; target: number; spring: Spring };
const axis = (s: Spring): Axis => ({ value: 0, velocity: 0, target: 0, spring: s });

type Drag = { id: number; x: number; y: number; from: number; live: boolean; trail: { t: number; deg: number }[] };

function subscribe(query: string) {
  return (onChange: () => void) => {
    const mql = window.matchMedia(query);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  };
}

function useMedia(query: string) {
  const sub = useCallback((onChange: () => void) => subscribe(query)(onChange), [query]);
  return useSyncExternalStore(
    sub,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/**
 * The signature object, laid out like a printed business card: white stock with
 * name, title, contact lines and a small QR on the front; a black back with the link. The one thing in the product
 * lifted off the page (shadow-card), and the one thing that moves like an object.
 *
 * - Grab it and drag sideways: it turns with the hand, 1:1. Let go and it keeps the
 *   hand's speed, projects where a flick would land, and settles face-on there.
 *   It can be caught and reversed mid-turn.
 * - Click, tap, Enter or Space turns it over.
 * - A mouse or trackpad tilts it toward the pointer, with a sheen. Touch never tilts.
 * - Reduced motion: no tilt, no turning; the two sides crossfade.
 */
export function BusinessCard({
  name,
  headline,
  host,
  qrSvg,
  details,
  size = "md",
  placeholder = false,
  look: style = DEFAULT_LOOK,
  className,
  cardClassName,
}: {
  name: string;
  headline: string;
  host: string;
  qrSvg: string;
  /** Contact lines: the first three print on the front (the third from sm up), the rest on the back. */
  details: string[];
  size?: "md" | "lg";
  /** The card shows example text, faded. */
  placeholder?: boolean;
  /** Stock colour, typeface and layout the owner picked. */
  look?: CardStyle;
  className?: string;
  /** Classes for the card itself, not the hint below it (e.g. a resting angle). */
  cardClassName?: string;
}) {
  const [flipped, setFlipped] = useState(false);
  const reduceMotion = useMedia("(prefers-reduced-motion: reduce)");
  const finePointer = useMedia("(hover: hover) and (pointer: fine)");
  const canTilt = finePointer && !reduceMotion;

  const tilter = useRef<HTMLSpanElement>(null);
  const flipper = useRef<HTMLSpanElement>(null);
  const sheens = useRef<(HTMLSpanElement | null)[]>([]);
  const motion = useRef({ x: axis(FOLLOW), y: axis(FOLLOW), turn: axis(TURN), frame: 0, last: 0 });
  const drag = useRef<Drag | null>(null);
  const swallowClick = useRef(false);

  /** Write the current values straight to the elements: no React render per frame. */
  const paint = () => {
    const { x, y, turn } = motion.current;
    if (tilter.current) {
      tilter.current.style.transform = `rotateX(${(-y.value * 2 * MAX_TILT).toFixed(2)}deg) rotateY(${(x.value * 2 * MAX_TILT).toFixed(2)}deg)`;
    }
    if (flipper.current) flipper.current.style.transform = `rotateY(${turn.value.toFixed(2)}deg)`;
    for (const sheen of sheens.current) {
      if (sheen) sheen.style.transform = `translate(${(x.value * 60).toFixed(1)}%, ${(y.value * 60).toFixed(1)}%)`;
    }
  };

  /** One step of every spring per frame. Stops itself once everything is at rest. */
  const step = (now: number) => {
    const m = motion.current;
    const dt = Math.min((now - (m.last || now)) / 1000, 1 / 30);
    m.last = now;
    let moving = false;
    for (const a of [m.x, m.y, m.turn]) {
      if (a === m.turn && drag.current?.live) continue; // the hand has it
      const accel = -a.spring.stiffness * (a.value - a.target) - a.spring.damping * a.velocity;
      a.velocity += accel * dt;
      a.value += a.velocity * dt;
      const rest = a === m.turn ? 0.05 : 0.0005; // degrees for the turn, fractions for tilt
      if (Math.abs(a.value - a.target) < rest && Math.abs(a.velocity) < rest * 10) {
        a.value = a.target;
        a.velocity = 0;
      } else moving = true;
    }
    if (moving) {
      m.frame = requestAnimationFrame(step);
    } else {
      m.frame = 0;
      m.last = 0;
      // Fold whole turns away so the numbers stay small: 540° at rest is 180°.
      if (!drag.current) m.turn.value = m.turn.target = ((m.turn.target % 360) + 360) % 360;
    }
    paint();
  };

  const run = () => {
    const m = motion.current;
    if (!m.frame) m.frame = requestAnimationFrame(step);
  };

  const aimTilt = (x: number, y: number) => {
    const m = motion.current;
    m.x.target = x;
    m.y.target = y;
    run();
  };

  /** Send the card to a resting angle on a spring, starting from wherever it is now. */
  const settle = (target: number, s: Spring, velocity?: number) => {
    const { turn } = motion.current;
    turn.target = target;
    turn.spring = s;
    if (velocity !== undefined) turn.velocity = velocity;
    setFlipped(showsBack(target));
    run();
  };

  useEffect(() => {
    const m = motion.current;
    return () => cancelAnimationFrame(m.frame);
  }, []);

  // The OS setting changed: lay the card flat and face-on at once, keeping the side it showed.
  useEffect(() => {
    if (canTilt) return;
    const m = motion.current;
    m.x.value = m.x.target = m.y.value = m.y.target = 0;
    if (reduceMotion) {
      cancelAnimationFrame(m.frame);
      m.frame = 0;
      m.turn.value = m.turn.target = 0;
      if (flipper.current) flipper.current.style.transform = "";
    }
    if (tilter.current) tilter.current.style.transform = "";
  }, [canTilt, reduceMotion]);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (reduceMotion || !e.isPrimary || e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: 0, live: false, trail: [] };
  };

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (d && d.id === e.pointerId) {
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (!d.live && Math.hypot(dx, dy) >= DRAG_SLOP) {
        if (Math.abs(dx) > Math.abs(dy)) {
          // Sideways: it's a turn. Take the card from wherever it is, even mid-flight.
          d.live = true;
          d.x = e.clientX;
          d.from = motion.current.turn.value;
          motion.current.turn.velocity = 0;
          e.currentTarget.setPointerCapture(e.pointerId);
          aimTilt(0, 0);
        } else {
          drag.current = null; // Up or down: it's a scroll, not ours.
        }
      }
      if (d.live) {
        // One card width of travel is half a turn, so the edge under the finger stays under it.
        const deg = d.from + ((e.clientX - d.x) / e.currentTarget.offsetWidth) * 180;
        const turn = motion.current.turn;
        turn.value = turn.target = deg;
        d.trail.push({ t: e.timeStamp, deg });
        while (d.trail.length > 2 && e.timeStamp - d.trail[0]!.t > 100) d.trail.shift();
        paint();
        return;
      }
    }
    if (canTilt && e.pointerType !== "touch" && !drag.current?.live) {
      const r = e.currentTarget.getBoundingClientRect();
      aimTilt((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
    }
  };

  /** Let go: hand the finger's speed to the spring and land on the face nearest where a flick would stop. */
  const release = (e: PointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.live) return;
    swallowClick.current = !cancelled;
    setTimeout(() => (swallowClick.current = false), 0);
    // The release point counts too: a finger that stopped before letting go hands off no speed.
    if (!cancelled) d.trail.push({ t: e.timeStamp, deg: motion.current.turn.value });
    while (d.trail.length > 1 && e.timeStamp - d.trail[0]!.t > 100) d.trail.shift();
    const first = d.trail[0];
    const last = d.trail.at(-1);
    const velocity =
      !cancelled && first && last && last.t > first.t ? ((last.deg - first.deg) / (last.t - first.t)) * 1000 : 0;
    const resting = motion.current.turn.value + project(velocity);
    settle(Math.round(resting / 180) * 180, THROW, velocity);
  };

  /** Tap, click, Enter or Space: turn it over one half-turn, always the same way, like a real card. */
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (swallowClick.current) {
      e.preventDefault();
      swallowClick.current = false;
      return;
    }
    if (reduceMotion) return setFlipped((f) => !f);
    const { turn } = motion.current;
    settle(Math.round(turn.target / 180) * 180 + 180, TURN);
  };

  const L = cardLook(style);
  const vars = {
    "--card-bg": L.bg,
    "--card-ink": L.ink,
    "--card-muted": L.muted,
    "--card-edge": L.edge,
    "--card-back": L.back,
    "--card-back-muted": L.backMuted,
  } as React.CSSProperties;
  const font = FONT[style.font];
  const qr = (sizes: string, tile: boolean) => (
    <span
      className={cn("block shrink-0 [&_svg]:block [&_svg]:size-full", sizes, tile && "bg-white p-1.5")}
      aria-hidden
      dangerouslySetInnerHTML={{ __html: qrSvg }}
    />
  );
  const qrSize = cn("size-16 max-[359px]:size-11", size === "lg" ? "sm:size-24" : "sm:size-20");
  const nameEl = (
    <span
      className={cn(
        "line-clamp-2 leading-[1.05] break-words",
        font.name,
        nameSize(name, size),
        // Example text is muted, never faded further: it still has to be read.
        placeholder && "text-(--card-muted)",
      )}
    >
      {name}
    </span>
  );

  const pad = cn("max-[359px]:p-4", size === "lg" ? "p-6 sm:p-7" : "p-5 sm:p-6");
  const small = size === "lg" ? "text-small" : "text-caption";
  const face = "absolute inset-0 block overflow-hidden rounded-xl shadow-card";

  return (
    <div className={cn("group/card", newsreader.variable, plexCondensed.variable, className)}>
      <button
        type="button"
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => release(e, false)}
        onPointerCancel={(e) => release(e, true)}
        onPointerLeave={() => aimTilt(0, 0)}
        aria-pressed={flipped}
        style={vars}
        className={cn(
          "relative block aspect-[1.75/1] w-full cursor-pointer rounded-xl text-left outline-none select-none perspective-distant focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-4 focus-visible:ring-offset-background",
          // Sideways drags turn the card; vertical ones still scroll the page.
          !reduceMotion && "cursor-grab touch-pan-y active:cursor-grabbing",
          cardClassName,
        )}
      >
        <span className="sr-only">{flipped ? "Turn the card to the front. " : "Turn the card over. "}</span>
        <span ref={tilter} className="absolute inset-0 block transform-3d">
          <span ref={flipper} className="absolute inset-0 block transform-3d">
            {/* Front */}
            <span
              aria-hidden={flipped}
              data-motion-safe={reduceMotion || undefined}
              className={cn(
                face,
                "border border-(--card-edge) bg-(--card-bg) text-(--card-ink) backface-hidden",
                font.family,
                reduceMotion && "transition-opacity duration-200 ease-out",
                reduceMotion && flipped && "opacity-0",
              )}
            >
              {style.layout === "minimal" ? (
                // Just the name: everything else is on the back.
                <span className={cn("flex h-full flex-col items-center justify-center gap-1.5 text-center", pad)}>
                  {nameEl}
                  {headline && (
                    <span className={cn("line-clamp-2 leading-snug break-words text-(--card-muted)", small)}>
                      {headline}
                    </span>
                  )}
                </span>
              ) : (
                // Printed like a real card: name and title on top, contact lines bottom-left, a small QR bottom-right.
                <span className={cn("flex h-full flex-col justify-between gap-3 max-[359px]:gap-2", pad)}>
                  <span className="block min-w-0">
                    {nameEl}
                    {headline && (
                      <span className={cn("mt-1 line-clamp-2 leading-snug break-words text-(--card-muted)", small)}>
                        {headline}
                      </span>
                    )}
                  </span>
                  <span className="flex min-w-0 items-end justify-between gap-4">
                    <span className={cn("flex min-w-0 flex-col gap-0.5 leading-snug", small)}>
                      {details.slice(0, 3).map((d, i) => (
                        <span
                          key={d}
                          className={cn(
                            "block truncate text-(--card-muted)",
                            i === 1 && "max-[359px]:hidden",
                            i === 2 && "hidden sm:block",
                          )}
                        >
                          {d}
                        </span>
                      ))}
                      <span className="block truncate font-bold" aria-live={size === "lg" ? "polite" : undefined}>
                        {host}
                      </span>
                    </span>
                    {qr(qrSize, L.qrTile)}
                  </span>
                </span>
              )}
              <Sheen ref={(el) => void (sheens.current[0] = el)} tone={L.dark ? "light" : "dark"} />
            </span>

            {/* Back: a solid side, like the logo side of a printed card. */}
            <span
              aria-hidden={!flipped}
              data-motion-safe={reduceMotion || undefined}
              className={cn(
                face,
                "bg-(--card-back) text-white backface-hidden",
                font.family,
                reduceMotion ? cn("transition-opacity duration-200 ease-out", !flipped && "opacity-0") : "rotate-y-180",
              )}
            >
              {style.layout === "minimal" ? (
                <span className={cn("flex h-full items-center gap-5", pad)}>
                  {qr(size === "lg" ? "size-20 sm:size-28" : "size-20 sm:size-24", true)}
                  <span className={cn("flex min-w-0 flex-col gap-0.5 leading-snug", small)}>
                    <span className="block truncate font-bold">{host}</span>
                    {details.slice(0, 4).map((d) => (
                      <span key={d} className="block truncate text-(--card-back-muted)">
                        {d}
                      </span>
                    ))}
                  </span>
                </span>
              ) : (
                <span className={cn("flex h-full flex-col justify-center gap-2", pad)}>
                  <span
                    className={cn(
                      "block truncate",
                      font.name,
                      size === "lg" ? "text-title sm:text-headline" : "text-title",
                    )}
                  >
                    {host}
                  </span>
                  {details.length > 3 && (
                    <span className={cn("flex min-w-0 flex-col gap-0.5 text-(--card-back-muted)", small)}>
                      {details.slice(3, 6).map((d) => (
                        <span key={d} className="block truncate">
                          {d}
                        </span>
                      ))}
                    </span>
                  )}
                </span>
              )}
              <Sheen ref={(el) => void (sheens.current[1] = el)} tone="light" />
            </span>
          </span>
        </span>
      </button>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-caption text-slate" aria-hidden>
        <RotateCcwIcon className="size-3.5" />
        {reduceMotion
          ? `${finePointer ? "Click" : "Tap"} the card to see the ${flipped ? "front" : "back"}`
          : `${finePointer ? "Click or drag" : "Tap or swipe"} the card to turn it over`}
      </p>
    </div>
  );
}

/**
 * A soft highlight that follows the pointer across the face, so the card
 * reads as a surface catching light. Fades in only while a mouse is over it.
 */
function Sheen({ ref, tone }: { ref: (el: HTMLSpanElement | null) => void; tone: "light" | "dark" }) {
  return (
    <span className="pointer-events-none absolute inset-0 block overflow-hidden rounded-xl opacity-0 transition-opacity duration-200 ease-out group-hover/card:opacity-100 motion-reduce:hidden">
      <span
        ref={ref}
        className={cn(
          "absolute -inset-1/2 block",
          tone === "light"
            ? "bg-[radial-gradient(circle_at_center,rgb(255_255_255/0.16),transparent_45%)]"
            : "bg-[radial-gradient(circle_at_center,rgb(255_255_255/0.6),transparent_45%)]",
        )}
      />
    </span>
  );
}

/**
 * The name steps down a size when it is long, so it fits two lines beside nothing
 * (the QR sits below it). line-clamp-2 is the backstop for anything longer still.
 */
function nameSize(name: string, size: "md" | "lg") {
  const long = name.length > 34;
  if (size === "lg") return long ? "text-title sm:text-headline" : "text-headline sm:text-display";
  return long ? "text-title" : "text-title sm:text-headline";
}

const DEFAULT_LOOK = cardStyleSchema.parse({});

/** Each typeface with the weight and spacing its name is set in. */
const FONT = {
  sans: { family: "font-sans", name: "font-extrabold tracking-[-0.03em]" },
  serif: { family: "font-(family-name:--font-minimal)", name: "font-semibold tracking-[-0.01em]" },
  condensed: { family: "font-(family-name:--font-ledger)", name: "font-bold tracking-[-0.01em]" },
} satisfies Record<CardStyle["font"], { family: string; name: string }>;
