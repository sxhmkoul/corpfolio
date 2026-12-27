"use client";

import { useEffect, useRef } from "react";

/** The sections of the page in the header, with a marker that slides to the one being read. Plain links without a script. */
export function SiteTrail({ items }: { items: { id: string; label: string }[] }) {
  const nav = useRef<HTMLElement>(null);
  const ids = items.map((i) => i.id).join(" ");

  useEffect(() => {
    const el = nav.current;
    if (!el) return;
    const links = new Map([...el.querySelectorAll("a")].map((a) => [a.hash.slice(1), a]));
    let here = "";
    const mark = (id: string) => {
      const link = links.get(id);
      links.get(here)?.removeAttribute("aria-current");
      here = link ? id : "";
      link?.setAttribute("aria-current", "location");
      el.toggleAttribute("data-marked", Boolean(link));
      if (!link) return;
      el.style.setProperty("--x", `${link.offsetLeft}px`);
      el.style.setProperty("--w", `${link.offsetWidth}px`);
    };
    // The section across the middle of the screen is the one being read. Between listed ones, none is.
    const across = new Set<string>();
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) across.add(e.target.id);
          else across.delete(e.target.id);
        }
        const next = ids.split(" ").findLast((id) => across.has(id)) ?? "";
        if (next !== here) mark(next);
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    for (const id of links.keys()) {
      const section = document.getElementById(id);
      if (section) seen.observe(section);
    }
    const resized = new ResizeObserver(() => mark(here));
    resized.observe(el);
    return () => {
      seen.disconnect();
      resized.disconnect();
      mark("");
    };
  }, [ids]);

  return (
    <nav ref={nav} aria-label="On this page" className="site-trail">
      {items.map((i) => (
        <a key={i.id} href={`#${i.id}`}>
          {i.label}
        </a>
      ))}
    </nav>
  );
}
