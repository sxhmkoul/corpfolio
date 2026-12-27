"use client";

import { useEffect, useRef } from "react";
import { jobAt, lengthOf, monthLabel, stepsOf, ticksFor, type Job } from "@/lib/profile/career";
import { cn } from "@/lib/utils";
import { useNow } from "./use-now";

const CALM = "(prefers-reduced-motion: reduce)";
/** The share of the remaining distance covered in one 60 Hz frame. */
const FOLLOW = 0.15;
/** How far the pointer's own swell reaches, and how a ripple travels, in pixels and seconds. */
const LENS = 78;
const RIPPLE = { speed: 620, width: 44, lasts: 1.5 };
const MAX_RIPPLES = 4;

const share = (n: number) => `${(n * 100).toFixed(3)}%`;

/**
 * The owner's career as a field of squares, one column to every few weeks, rising a step with each job, over an axis in
 * years. A line stands at one moment of it and says what they did then. It sweeps across once as the page opens
 * (site.css), drawing everything behind it, and then goes where the reader points.
 *
 * The steps and the axis are plain markup and CSS, right without a script. The canvas takes the squares over so they can
 * move. It repeats what the Experience section says in words, so it is hidden from screen readers.
 */
export function CareerLine({ jobs, updated, idle }: { jobs: Job[]; updated: number; idle: string }) {
  const field = useRef<HTMLDivElement>(null);
  const now = useNow(updated);
  const from = jobs[0]!.from;
  const place = (month: number) => (month - from) / (now - from);
  const steps = stepsOf(jobs, now);
  const current = jobAt(jobs, now - 0.5);

  useEffect(() => {
    const el = field.current;
    const stage = el?.closest<HTMLElement>("[data-part='career']");
    const canvas = el?.querySelector("canvas");
    const pen = canvas?.getContext("2d");
    const line = el?.querySelector<HTMLElement>(".site-datum");
    const flag = line?.querySelector<HTMLElement>(".site-flag");
    const ground = el?.querySelector<HTMLElement>(".site-steps");
    if (!el || !stage || !canvas || !pen || !line || !flag || !ground) return;
    const [when, role, where] = [...flag.children] as HTMLElement[];
    const names = [...el.querySelectorAll<HTMLElement>(".site-names > p")];
    /** Where each company stands, for those high enough to meet the words at the line. */
    let high: { name: HTMLElement; from: number; to: number }[] = [];

    const steps = stepsOf(jobs, now);
    const calm = window.matchMedia(CALM).matches;
    const still = Boolean(el.closest("[data-still]"));
    let ink = "";
    let accent = "";
    let faint = "";
    /** The field's size, the squares' spacing, and how far the canvas runs on past the field on either side. */
    let [width, height, tall, gap, run] = [0, 0, 0, 16, 0];
    let at = 1;
    let goal = 1;
    let active = -2;
    let frame = 0;
    let last = 0;
    const lens = { x: 0, y: 0, now: 0, goal: 0 };
    let ripples: { x: number; y: number; born: number }[] = [];

    const colours = () => {
      const style = getComputedStyle(el);
      [ink, accent, faint] = ["--site-ink", "--site-accent", "--site-rule"].map((v) => style.getPropertyValue(v)) as [
        string,
        string,
        string,
      ];
    };
    const measure = () => {
      width = el.clientWidth;
      height = el.clientHeight;
      tall = ground.clientHeight;
      gap = parseFloat(getComputedStyle(el).getPropertyValue("--gap")) || 16;
      run = Math.ceil(Math.max(0, el.getBoundingClientRect().left) / gap) * gap;
      const dots = Math.min(2, window.devicePixelRatio);
      canvas.width = Math.round((width + run * 2) * dots);
      canvas.height = Math.round(height * dots);
      const words = flag.offsetTop + flag.offsetHeight;
      high = names
        .filter((n) => n.offsetTop + ground.offsetTop < words)
        .map((name) => ({
          name,
          from: name.offsetLeft,
          to: name.offsetLeft + (name.firstElementChild?.clientWidth ?? 0),
        }));
      canvas.style.left = `${-run}px`;
      canvas.style.width = `${width + run * 2}px`;
      pen.setTransform(dots, 0, 0, dots, run * dots, 0);
    };

    /** The line is swept by CSS as the page opens, so that part needs no script. This only reads where it is. */
    const sweeping = () => stage.getAnimations().some((a) => a.playState === "running");
    const sweptTo = () => parseFloat(getComputedStyle(stage).getPropertyValue("--site-swept")) / 100;

    const draw = (time: number, swept: boolean) => {
      const x0 = at * width;
      const small = gap / 16;
      const paths = { ink: new Path2D(), accent: new Path2D(), faint: new Path2D() };
      const rows = Math.ceil(height / gap);
      for (let x = -run + gap / 2; x < width + run; x += gap) {
        const month = from + (x / width) * (now - from);
        const step = x < 0 || x > width ? undefined : steps.find((s) => month < s.to);
        const lit = !step || (swept && x > x0) ? 0 : step.level * tall;
        const near = Math.exp(-(((x - x0) / (52 * small)) ** 2));
        for (let row = 0; row < rows; row++) {
          const y = height - (row + 0.5) * gap;
          const on = (row + 0.5) * gap <= lit;
          let swell = near * (swept ? 7 : 3);
          if (lens.now > 0.01) {
            const far = (x - lens.x) ** 2 + (y - lens.y) ** 2;
            swell += 10 * lens.now * Math.exp(-far / (2 * (LENS * small) ** 2));
          }
          for (const r of ripples) {
            const age = (time - r.born) / 1000;
            const off = Math.hypot(x - r.x, y - r.y) - age * RIPPLE.speed;
            swell += 7 * (1 - age / RIPPLE.lasts) * Math.exp(-((off / RIPPLE.width) ** 2));
          }
          const size = Math.min(gap - 1.5, (on ? 4.5 + swell : 1.75 + swell * 0.34) * small);
          paths[!on ? "faint" : step!.job === active ? "accent" : "ink"].rect(x - size / 2, y - size / 2, size, size);
        }
      }
      pen.clearRect(-run, 0, width + run * 2, height);
      for (const [path, colour] of [
        [paths.faint, faint],
        [paths.ink, ink],
        [paths.accent, accent],
      ] as const) {
        pen.fillStyle = colour;
        pen.fill(path);
      }
    };

    /** Says what the owner was doing at the line, and marks that job on the axis. */
    const say = () => {
      const month = from + Math.min(0.9999, Math.max(0, at)) * (now - from);
      const today = at > 0.997;
      when!.textContent = today ? "Now" : monthLabel(month);
      // Past the middle the words stand on the other side of the line, so they are never off the page.
      flag.dataset.side = at > (width < 640 ? 0.42 : 0.62) ? "before" : "after";
      const x = at * width;
      const before = flag.dataset.side === "before";
      for (const n of high) {
        const [left, right] = before ? [x - flag.offsetWidth, x] : [x, x + flag.offsetWidth];
        n.name.toggleAttribute("data-behind", n.from < right + 8 && n.to > left - 8);
      }
      const job = jobAt(jobs, month);
      if (job === active) return;
      if (active !== -2 && !calm && !sweeping()) ripple(at * width, height);
      active = job;
      role!.textContent = jobs[job]?.role ?? (month > now - 1.5 ? idle : "");
      where!.textContent = jobs[job]?.company ?? "";
      for (const part of el.querySelectorAll<HTMLElement>("[data-job]"))
        part.toggleAttribute("data-on", part.dataset.job === String(job));
    };

    const ripple = (x: number, y: number) => {
      ripples = [...ripples.slice(1 - MAX_RIPPLES), { x, y, born: performance.now() }];
    };

    const tick = (time: number) => {
      const passed = Math.min(4, (time - last) / (1000 / 60));
      last = time;
      const swept = sweeping();
      if (swept) {
        at = sweptTo();
        line.style.transform = "";
      } else {
        const part = calm ? 1 : 1 - (1 - FOLLOW) ** passed;
        at += (goal - at) * part;
        if (Math.abs(goal - at) < 0.0004) at = goal;
        line.style.transform = `translateX(${share(at)})`;
      }
      lens.now += (lens.goal - lens.now) * (calm ? 1 : 1 - 0.86 ** passed);
      ripples = ripples.filter((r) => time - r.born < RIPPLE.lasts * 1000);
      say();
      draw(time, swept);
      if (sweepEnds && !swept) {
        sweepEnds = false;
        ripple(width, height);
      }
      const busy = swept || at !== goal || Math.abs(lens.goal - lens.now) > 0.01 || ripples.length > 0;
      frame = busy ? requestAnimationFrame(tick) : 0;
    };
    const go = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    /** Draws in this very frame, for when the canvas has just been emptied. */
    const redraw = () => {
      cancelAnimationFrame(frame);
      last = performance.now();
      tick(last);
    };
    let sweepEnds = sweeping();

    const pointAt = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      lens.x = e.clientX - box.left;
      lens.y = e.clientY - box.top;
      lens.goal = lens.y < box.height + 40 ? 1 : 0;
      goal = Math.min(1, Math.max(0, lens.x / box.width));
      go();
    };
    const move = (e: PointerEvent) => {
      // A finger moves the line only on the field itself; anywhere else it is scrolling the page.
      if (e.pointerType === "mouse" || el.contains(e.target as Node)) pointAt(e);
    };
    const press = (e: PointerEvent) => {
      if (!el.contains(e.target as Node)) return;
      pointAt(e);
      if (!calm) ripple(lens.x, lens.y);
    };
    const leave = (e: PointerEvent) => {
      lens.goal = 0;
      if (e.pointerType === "mouse") goal = 1;
      go();
    };
    /** With no pointer to carry the line, the scroll takes it back through the years. */
    const rewind = () => {
      const past = -stage.getBoundingClientRect().top / (stage.offsetHeight * 0.8);
      goal = 1 - Math.min(1, Math.max(0, past));
      if (past < 1.2) go();
    };
    const again = (e: AnimationEvent) => {
      if (e.target !== stage) return;
      sweepEnds = true;
      go();
    };
    const recolour = () => {
      colours();
      go();
    };

    colours();
    measure();
    if (!sweepEnds && !still && !calm) ripple(width, height);
    redraw();
    // The words take their side of the line before they may move, or they would slide across it as the page opens.
    flag.getBoundingClientRect();
    el.dataset.live = "";
    const resized = new ResizeObserver(() => {
      measure();
      redraw();
    });
    resized.observe(el);
    // The editor's preview changes the colours without loading the page again.
    const restyled = new MutationObserver(recolour);
    const theme = el.closest("[data-theme]");
    if (theme) restyled.observe(theme, { attributes: true, attributeFilter: ["style"] });
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", press);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointercancel", leave);
    stage.addEventListener("animationstart", again);
    const coarse = window.matchMedia("(pointer: coarse)").matches && !calm;
    if (coarse) window.addEventListener("scroll", rewind, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      restyled.disconnect();
      delete el.dataset.live;
      line.style.transform = "";
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", press);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointercancel", leave);
      stage.removeEventListener("animationstart", again);
      window.removeEventListener("scroll", rewind);
    };
  }, [jobs, now, from, idle]);

  const outline = steps.flatMap((s) => [
    `${share(place(s.from))} ${share(1 - s.level)}`,
    `${share(place(s.to))} ${share(1 - s.level)}`,
  ]);
  const axis = (most: number, className: string) => (
    <ul className={cn("site-ticks", className)}>
      {ticksFor(from, now, most)
        .filter((t) => place(t.month) < 0.95)
        .map((t) => (
          <li key={t.month} style={{ left: share(place(t.month)) }}>
            {t.label}
          </li>
        ))}
    </ul>
  );
  return (
    <div aria-hidden className="flex min-h-0 flex-1 flex-col select-none">
      <div ref={field} className="site-field">
        <div className="site-dots" />
        <div className="site-steps">
          <div className="site-dots" style={{ clipPath: `polygon(0 100%, ${outline.join(", ")}, 100% 100%)` }} />
        </div>
        <canvas className="pointer-events-none absolute inset-y-0 h-full max-w-none" />
        <div className="site-names">
          {jobs.map((j, i) => (
            <p
              key={j.id}
              data-job={i}
              data-on={i === current ? "" : undefined}
              style={{
                left: share(place(j.from)),
                width: share(place(j.to ?? now) - place(j.from)),
                bottom: share(steps.find((s) => s.job === i)?.level ?? 0),
              }}
            >
              <span>
                {j.company || j.role}
                <small>{lengthOf(j, now)}</small>
              </span>
            </p>
          ))}
        </div>
        <div className="site-datum">
          <p className="site-flag" data-side="before">
            <span>Now</span>
            <span>{jobs[current]?.role ?? idle}</span>
            <span>{jobs[current]?.company}</span>
          </p>
        </div>
        <div className="site-spans">
          {jobs.map((j, i) => (
            <span
              key={j.id}
              data-job={i}
              data-on={i === current ? "" : undefined}
              style={{ left: share(place(j.from)), width: share(place(j.to ?? now) - place(j.from)) }}
            />
          ))}
        </div>
      </div>
      {axis(11, "max-sm:hidden")}
      {axis(4, "sm:hidden")}
    </div>
  );
}
