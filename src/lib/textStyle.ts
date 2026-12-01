import type { DesignItem } from "../types";

/** The look of the text you last styled: a new text object starts with it, so a whole design stays consistent without restyling each one. */
export const TEXT_STYLE_KEYS = ["fontFamily", "fontSize", "color", "weight", "italic", "underline", "caps", "align", "lineHeight", "letterSpacing", "kerning", "textStroke"] as const;
type StyleKey = (typeof TEXT_STYLE_KEYS)[number];
export type TextStyle = Partial<Pick<DesignItem, StyleKey>>;
const KEY = "sheetshow.lastTextStyle";

let current: TextStyle = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; } })();
export const lastTextStyle = (): TextStyle => current;

/** Remembers the style-related parts of a change made to a text object (a cleared setting is forgotten). */
export function rememberTextStyle(patch: Partial<DesignItem>) {
  let next: TextStyle | null = null;
  for (const key of TEXT_STYLE_KEYS) {
    if (!(key in patch)) continue;
    next = next ?? { ...current };
    const value = (patch as Record<string, unknown>)[key];
    if (value === undefined) delete (next as Record<string, unknown>)[key]; else (next as Record<string, unknown>)[key] = value;
  }
  if (!next) return;
  current = next;
  try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* storage unavailable */ }
}
