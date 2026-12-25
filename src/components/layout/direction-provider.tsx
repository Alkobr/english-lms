"use client";

import { Direction } from "radix-ui";

/**
 * Tells every Radix primitive (select, menus, tabs, dialogs, tooltips) the reading direction.
 * Without it they assume left to right, even when <html dir="rtl">.
 */
export function DirectionProvider({ dir, children }: { dir: "ltr" | "rtl"; children: React.ReactNode }) {
  return <Direction.DirectionProvider dir={dir}>{children}</Direction.DirectionProvider>;
}
