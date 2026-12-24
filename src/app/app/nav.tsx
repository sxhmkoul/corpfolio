"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/app/profile", label: "Profile" },
  { href: "/app/library", label: "Library" },
  // "Links" on phones, where the wordmark is one letter, so all five fit at 320px.
  { href: "/app/links", label: "Private links", short: "Links" },
  { href: "/app/card", label: "Card" },
  { href: "/app/settings", label: "Settings" },
] as const;

export function AppNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="App"
      className="flex min-w-0 [scrollbar-width:none] gap-0 overflow-x-auto sm:gap-0.5 [&::-webkit-scrollbar]:hidden"
    >
      {ITEMS.map((item) => {
        const active = path.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex h-14 items-center border-b-2 px-1.5 text-small font-semibold whitespace-nowrap transition-colors min-[360px]:px-2 sm:px-3 ${
              active
                ? "border-white text-white"
                : "border-transparent text-on-ink-muted hover:border-on-ink-muted hover:text-white"
            }`}
          >
            {"short" in item ? (
              <>
                <span className="sm:hidden">{item.short}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </>
            ) : (
              item.label
            )}
          </Link>
        );
      })}
    </nav>
  );
}
