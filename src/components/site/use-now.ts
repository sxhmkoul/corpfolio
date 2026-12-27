"use client";

import { useSyncExternalStore } from "react";
import { monthOf } from "@/lib/profile/career";

const never = () => () => {};

/**
 * The current month, as a career counts them. The page is made ahead of time, so it is drawn as of the owner's last
 * change and moves on to the reader's own month once it runs.
 */
export const useNow = (updated: number) =>
  useSyncExternalStore(
    never,
    () => Math.max(updated, monthOf(new Date())),
    () => updated,
  );
