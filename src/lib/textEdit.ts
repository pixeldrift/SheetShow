import type { CharStyle, DesignItem, TextRun } from "../types";
import { applyStyle, normalizeRuns, PARA_KEYS, paragraphSpan, stripKeys } from "./runs";
import { fieldDisplayName } from "./data";

/** What a character-style change does to a text object, given its current text and runs. */
export type CharChange = { runs: TextRun[] | undefined; boxPatch: Partial<DesignItem> };

/**
 * A style change on a highlighted stretch (`sel`), or on the whole text when nothing is highlighted. Character settings apply to
 * exactly the stretch; paragraph settings (alignment, line height) apply to every paragraph the stretch touches. A change with no
 * highlight becomes the object's own setting and clears any stretch overrides of the same setting.
 */
export function changeChars(text: string, current: TextRun[] | undefined, sel: { from: number; to: number } | null, change: CharStyle): CharChange {
  if (sel) {
    const paraChange: CharStyle = {}, charChange: CharStyle = {};
    for (const k of Object.keys(change) as (keyof CharStyle)[]) ((PARA_KEYS as readonly string[]).includes(k) ? paraChange : charChange)[k] = change[k] as never;
    let runs = current;
    if (Object.keys(charChange).length) runs = applyStyle(runs, sel.from, sel.to, charChange, text.length);
    if (Object.keys(paraChange).length) { const [a, b] = paragraphSpan(text, sel.from, sel.to); runs = applyStyle(runs, a, b, paraChange, text.length); }
    return { runs, boxPatch: {} };
  }
  const boxPatch = { ...change } as Partial<DesignItem>;
  if (change.letterSpacing === 0) boxPatch.letterSpacing = undefined;
  return { runs: stripKeys(current, Object.keys(change), text.length), boxPatch };
}

/** What a linked text shows while it is edited: its field as a {{token}}, so field names and your own words can be mixed. */
export const draftOf = (item: DesignItem): { draft: string; runs: TextRun[] | undefined } => ({
  draft: item.field ? `{{${item.field.startsWith("__") ? fieldDisplayName(item.field) : item.field}}}` : item.text ?? "",
  runs: item.field ? undefined : item.runs,
});

/**
 * The change an edited draft makes to its object, or null when nothing changed. A draft that is exactly one known field stays a
 * real link to it; anything else becomes typed text (with its character styles).
 */
export function patchFromDraft(item: DesignItem, draft: string, runs: TextRun[] | undefined, knownFields: string[]): Partial<DesignItem> | null {
  const whole = draft.trim().match(/^\{\{\s*([^{}|#^/]+?)\s*\}\}$/);
  const named = whole && knownFields.find((f) => f === whole[1] || fieldDisplayName(f).toLowerCase() === whole[1].toLowerCase());
  const next: Partial<DesignItem> = named ? { field: named, text: fieldDisplayName(named), runs: undefined } : { field: undefined, text: draft, runs: normalizeRuns(runs, draft.length) };
  if (next.field === item.field && next.text === item.text && JSON.stringify(next.runs) === JSON.stringify(item.runs)) return null;
  return next;
}
