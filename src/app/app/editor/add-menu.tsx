"use client";

import { Menu } from "@base-ui/react/menu";
import { useRef } from "react";
import type { Box } from "@/app/preview/preview-message";
import { SECTION_KEYS, SECTION_LABELS, WIDGET_KEYS, type SectionKey } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import type { PreviewBox } from "./use-preview-channel";

const isWidget = (key: SectionKey) => (WIDGET_KEYS as readonly SectionKey[]).includes(key);
const GROUPS = [
  { title: "Add a section", keys: SECTION_KEYS.filter((k) => !isWidget(k)) },
  { title: "Add a widget", keys: SECTION_KEYS.filter(isWidget) },
];

/**
 * What can go in the spot the owner chose in the preview. It belongs to the editor, which knows what isn't on
 * the page yet, and opens at the button inside the preview frame, whose page is drawn smaller than it is.
 */
export function AddMenu({
  box,
  open,
  at,
  options,
  onChoose,
  onClose,
}: {
  box: PreviewBox;
  open: boolean;
  /** The button that opened it, inside the preview's frame. */
  at: Box | undefined;
  options: SectionKey[];
  onChoose: (key: SectionKey) => void;
  onClose: () => void;
}) {
  const chosen = useRef(false);
  const frame = () => box.current?.querySelector("iframe") ?? null;
  const anchor = {
    getBoundingClientRect: () => {
      const el = frame();
      if (!el || !at) return new DOMRect();
      const outer = el.getBoundingClientRect();
      const scale = outer.width / el.offsetWidth;
      return new DOMRect(outer.left + at.left * scale, outer.top + at.top * scale, at.width * scale, at.height * scale);
    },
  };
  const groups = GROUPS.map((g) => ({ ...g, keys: g.keys.filter((k) => options.includes(k)) })).filter(
    (g) => g.keys.length > 0,
  );
  return (
    <Menu.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Menu.Portal>
        <Menu.Positioner anchor={anchor} sideOffset={6} collisionPadding={8} className="isolate z-50 outline-none">
          <Menu.Popup
            aria-label="Add here"
            // Closed without a choice, the owner is back where they were. After one, the new row has the focus.
            finalFocus={() => {
              const went = chosen.current;
              chosen.current = false;
              return went ? false : frame();
            }}
            className={cn(
              "max-h-(--available-height) origin-(--transform-origin) overflow-y-auto bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
              groups.length > 1 ? "grid w-[27rem] grid-cols-2" : "w-60",
            )}
          >
            {groups.length === 0 && (
              <p className="px-2 py-1.5 text-small text-muted-foreground">Every section is on this page already.</p>
            )}
            {groups.map((g) => (
              <Menu.Group key={g.title}>
                <Menu.GroupLabel className="px-2 pt-2 pb-1 text-caption text-muted-foreground">
                  {g.title}
                </Menu.GroupLabel>
                {g.keys.map((key) => (
                  <Menu.Item
                    key={key}
                    onClick={() => {
                      chosen.current = true;
                      onChoose(key);
                    }}
                    className="flex min-h-9 cursor-default items-center px-2 py-1.5 text-small outline-hidden select-none focus:bg-accent focus:text-accent-foreground"
                  >
                    {SECTION_LABELS[key]}
                  </Menu.Item>
                ))}
              </Menu.Group>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
