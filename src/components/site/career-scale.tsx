"use client";

import { PlusIcon } from "lucide-react";
import { useRef, type PointerEvent } from "react";
import { lengthOf, monthLabel, ticksFor, type Job } from "@/lib/profile/career";
import { cn } from "@/lib/utils";
import { useNow } from "./use-now";

export type ScaleRow = {
  id: string;
  role: string;
  /** Company and place. */
  where: string;
  dates: string;
  points: string[];
  /** Null when its dates can't be read: it is listed without a bar. */
  job: Job | null;
};

const share = (n: number) => `${(n * 100).toFixed(3)}%`;

/** Every job on one scale of time, so its length can be seen. A row opens on what the owner did there. */
export function CareerScale({ rows, updated }: { rows: ScaleRow[]; updated: number }) {
  const list = useRef<HTMLDivElement>(null);
  const now = useNow(updated);
  const jobs = rows.flatMap((r) => r.job ?? []);
  const from = Math.min(...jobs.map((j) => j.from));
  const place = (month: number) => (month - from) / (now - from);

  /** A hairline under the pointer, down through every job, with its month at the top. */
  const point = (e: PointerEvent) => {
    const el = list.current;
    const track = el?.querySelector<HTMLElement>(".site-years");
    const label = el?.querySelector<HTMLElement>(".site-plumb > span");
    if (!el || !track || !label || e.pointerType !== "mouse") return;
    const box = track.getBoundingClientRect();
    const at = (e.clientX - box.left) / box.width;
    el.toggleAttribute("data-pointed", at >= 0 && at <= 1);
    if (at < 0 || at > 1) return;
    el.style.setProperty("--at", share(at));
    label.textContent = monthLabel(from + Math.min(0.9999, at) * (now - from));
  };

  return (
    <div
      ref={list}
      className={cn("site-scale", jobs.length === 0 && "site-scale-plain")}
      onPointerMove={point}
      onPointerLeave={() => list.current?.removeAttribute("data-pointed")}
    >
      {jobs.length > 0 && (
        <div aria-hidden className="site-years">
          {[
            { most: 8, className: "max-sm:hidden" },
            { most: 4, className: "sm:hidden" },
          ].map(({ most, className }) => (
            <ul key={most} className={className}>
              {ticksFor(from, now, most)
                .filter((t) => place(t.month) < 0.94)
                .map((t) => (
                  <li key={t.month} style={{ left: share(place(t.month)) }}>
                    <span>{t.label}</span>
                  </li>
                ))}
            </ul>
          ))}
          <div className="site-plumb">
            <span />
          </div>
        </div>
      )}
      <ol data-items="">
        {rows.map((r, i) => {
          const head = (
            <>
              <span className="site-scale-job">
                <h3 className="text-[1.25rem] leading-snug font-semibold">{r.role}</h3>
                <span className="block text-[0.95rem] text-(--site-muted)">
                  {r.where && <span className="block">{r.where}</span>}
                  <span className="tabular-nums">{r.dates}</span>
                </span>
              </span>
              {r.job && (
                <span aria-hidden className="site-bar-track">
                  <span
                    className="site-bar"
                    data-now={r.job.to === null ? "" : undefined}
                    style={{ left: share(place(r.job.from)), width: share(place(r.job.to ?? now) - place(r.job.from)) }}
                  >
                    <span>{lengthOf(r.job, now)}</span>
                  </span>
                </span>
              )}
            </>
          );
          return (
            <li key={r.id} data-part="job">
              {r.points.length > 0 ? (
                <details open={i === 0}>
                  <summary>
                    {head}
                    <PlusIcon aria-hidden className="site-plus" />
                  </summary>
                  <ul className="site-scale-points">
                    {r.points.map((t, n) => (
                      <li key={n}>{t}</li>
                    ))}
                  </ul>
                </details>
              ) : (
                <div className="site-scale-head">{head}</div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
