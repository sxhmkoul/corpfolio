"use client";

import { MenuIcon, XIcon } from "lucide-react";
import { useRef } from "react";
import { SiteButton } from "./ui";

/** The sections of the page on a phone, where the header has no room for them. Opens without a script. */
export function SiteMenu({ items, contact }: { items: { href: string; label: string }[]; contact: string | null }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => {
    if (menu.current) menu.current.open = false;
  };
  return (
    <details
      ref={menu}
      className="group/menu shrink-0 md:hidden"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !menu.current?.open) return;
        close();
        menu.current.querySelector("summary")?.focus();
      }}
    >
      <summary className="-mr-2 flex min-h-11 cursor-pointer list-none items-center gap-2 px-2 text-[0.95rem] font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--site-ink) [&::-webkit-details-marker]:hidden">
        Menu
        <MenuIcon aria-hidden className="size-5 group-open/menu:hidden" />
        <XIcon aria-hidden className="hidden size-5 group-open/menu:block" />
      </summary>
      <nav
        aria-label="On this page"
        className="absolute inset-x-0 top-full z-10 border-y border-(--site-ink) bg-(--site-bg) px-5 pb-5 text-(--site-ink)"
      >
        <ul className="divide-y divide-(--site-rule)">
          {items.map((i) => (
            <li key={i.href}>
              <a
                href={i.href}
                onClick={close}
                className="flex min-h-12 items-center text-[1.05rem] font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--site-ink)"
              >
                {i.label}
              </a>
            </li>
          ))}
        </ul>
        {contact && (
          <SiteButton href={contact} onClick={close} primary className="mt-4 w-full">
            Get in touch
          </SiteButton>
        )}
      </nav>
    </details>
  );
}
