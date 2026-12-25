import { createCn } from "cn/config";

/** The named font sizes in globals.css. Listed so class merging treats `text-body` as a size, not a colour. */
export const TYPE_SCALE = ["caption", "small", "body", "lead", "title", "headline", "display", "hero"] as const;

export const cn = createCn({
  extend: { classGroups: { "font-size": [{ text: [...TYPE_SCALE] }] } },
});
