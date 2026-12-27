"use client";

import { useEffect, useLayoutEffect, useState, type Dispatch, type SetStateAction } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import type { Box } from "@/app/preview/preview-message";
import type { SitePart } from "@/lib/profile/library";
import {
  SECTION_KEYS,
  SECTION_LABELS,
  VIEW_KEYS,
  type ProfileData,
  type SectionKey,
  type ViewKey,
} from "@/lib/profile/schema";
import { addSection, moveSection, placeSection, putBack } from "@/lib/profile/site-order";
import { hasContent, showInView, visibleProfile } from "@/lib/profile/views";
import { usePreviewReplies, type usePreviewChannel } from "./use-preview-channel";

const UNDO_MS = 8000;

/** Opens the "Page layout" group at one part's row, with focus on it. */
function bringToRow(part: SitePart) {
  const group = document.getElementById("group-site");
  if (group instanceof HTMLDetailsElement) group.open = true;
  const row = group?.querySelector<HTMLElement>(`[data-row="${part}"] > button`);
  row?.focus({ preventScroll: true });
  row?.scrollIntoView({ block: "start" });
}

/**
 * The parts of the page as the owner works on them, in the list and in the preview alike: which one is open,
 * which view the preview shows, and every way to add, move or hide a section. Whatever changes the page points
 * at the part in the preview and offers to undo it.
 */
export function usePageParts(
  data: ProfileData,
  setData: Dispatch<SetStateAction<ProfileData>>,
  { box, postOrder, pointAt }: ReturnType<typeof usePreviewChannel>,
) {
  const [view, setView] = useState<ViewKey>("recruiter");
  const [selected, setSelected] = useState<SitePart | null>(null);
  /** Added since the editor opened. The preview shows these with sample content until they are filled in. */
  const [added, setAdded] = useState<SectionKey[]>([]);
  /** Empty when the editor opened. The preview shows them the same way, so a new site is a whole page at once. */
  const [blank] = useState(() => SECTION_KEYS.filter((k) => !hasContent(data, k)));
  /** Where "Add here" was last used in the preview, and whether its menu is open. */
  const [adding, setAdding] = useState<{ after: SectionKey | null; at: Box; open: boolean } | null>(null);
  const stopAdding = () => setAdding((a) => a && { ...a, open: false });

  const onSite = (key: SitePart) => data.site.sections.some((s) => s.key === key && !s.hidden);
  /** Sections the preview must show although the saved page wouldn't. In a fixed order, so moving reloads nothing. */
  const trying = SECTION_KEYS.filter(
    (k) => onSite(k) && (added.includes(k) || blank.includes(k) || (k === selected && !hasContent(data, k))),
  ).join(",");
  /** Those of them that this view doesn't leave out. */
  const tried = trying.split(",").filter((k) => !(data.views[view].hidden as string[]).includes(k));

  /** Whether the preview has this part on the page now. */
  const onShow = (key: SitePart) =>
    ["header", "hero", "footer", ...visibleProfile(data, view).sections, ...tried].includes(key);

  const order = data.site.sections
    .filter((s) => !s.hidden)
    .map((s) => s.key)
    .join(",");
  useEffect(() => postOrder(order.split(",") as SectionKey[]), [order, postOrder]);

  /** Makes a change to where one section sits, and offers to take exactly that back. */
  const change = (key: SectionKey, done: string, make: (d: ProfileData) => ProfileData) => {
    const before = data;
    const wasSeen = onShow(key);
    const wasAdded = added.includes(key);
    setData(make);
    toast(`${SECTION_LABELS[key]} ${done}`, {
      id: "page-change", // one at a time: each undo only fits the change just made
      duration: UNDO_MS,
      action: {
        label: "Undo",
        onClick: () => {
          setData((now) => putBack(now, before, key));
          if (!wasAdded) setAdded((all) => all.filter((k) => k !== key));
          if (wasSeen) pointAt(key, true);
          else setSelected((s) => (s === key ? null : s));
        },
      },
    });
  };
  const sections =
    (make: (all: ProfileData["site"]["sections"]) => ProfileData["site"]["sections"]) => (d: ProfileData) => ({
      ...d,
      site: { ...d.site, sections: make(d.site.sections) },
    });

  /** Each view leaves some sections out. Previews one that has this. */
  const viewWith = (key: SitePart) => {
    const lacks = (v: ViewKey) => (data.views[v].hidden as SitePart[]).includes(key);
    const having = VIEW_KEYS.find((v) => !lacks(v));
    if (lacks(view) && having) setView(having);
  };

  const select = (part: SitePart | null) => {
    setSelected(part);
    if (!part) return;
    viewWith(part);
    pointAt(part, !onShow(part));
  };

  /** Puts a section at the end of the page, for readers and in the preview. */
  const show = (key: SectionKey) => {
    change(
      key,
      "added",
      sections((all) => addSection(all, key)),
    );
    setAdded((all) => [...all, key]);
    viewWith(key);
    pointAt(key, true);
  };
  const add = (key: SectionKey) => {
    flushSync(() => {
      show(key);
      setSelected(key);
    });
    bringToRow(key);
  };
  /** Adds a section in the spot chosen in the preview, to the view it was chosen in. */
  const addHere = (key: SectionKey) => {
    if (!adding) return;
    flushSync(() => {
      change(key, "added", (d) => ({
        ...sections((all) => placeSection(all, key, adding.after))(d),
        views: showInView(d.views, view, key),
      }));
      setAdded((all) => [...all, key]);
      setSelected(key);
      stopAdding();
    });
    pointAt(key, true);
    bringToRow(key);
  };

  /** Drops a section after another one, or first of all. */
  const move = (key: SectionKey, after: SectionKey | null) => {
    change(
      key,
      "moved",
      sections((all) => placeSection(all, key, after)),
    );
    pointAt(key, true);
  };
  /** One place up or down. The button that did it is its own undo. */
  const step = (key: SectionKey, d: -1 | 1) => {
    setData(sections((all) => moveSection(all, key, d)));
    pointAt(key, true);
  };
  const hide = (key: SectionKey) => {
    change(
      key,
      "hidden",
      sections((all) => all.map((s) => (s.key === key ? { ...s, hidden: true } : s))),
    );
    setAdded((all) => all.filter((k) => k !== key));
    setSelected(null);
  };

  usePreviewReplies(box, (reply) => {
    if (reply.kind === "add") setAdding({ after: reply.after, at: reply.at, open: true });
    if (reply.kind !== "pick") return;
    flushSync(() => setSelected(reply.part));
    bringToRow(reply.part);
  });
  // Next keeps this editor alive behind other pages; a menu left open shouldn't be there on the way back.
  useLayoutEffect(() => stopAdding, []);

  return { view, setView, trying, tried, selected, select, show, add, move, step, hide, adding, stopAdding, addHere };
}
