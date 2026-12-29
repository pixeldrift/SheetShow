import type { CharStyle, DesignItem, TextRun } from "../types";
import { DESIGN } from "./designColors";

export const CHAR_KEYS = ["fontFamily", "fontSize", "color", "weight", "italic", "underline", "letterSpacing", "caps", "align", "lineHeight"] as const;
/** Settings that belong to a whole paragraph rather than to single characters. */
export const PARA_KEYS = ["align", "lineHeight"] as const;
/** The paragraph(s) around a stretch of `text`, as a range that includes each closing line break. */
export const paragraphSpan = (text: string, from: number, to: number): [number, number] => {
  const start = text.lastIndexOf("\n", Math.max(0, from) - 1) + 1;
  const nl = text.indexOf("\n", Math.max(from, to - 1));
  return [start, nl < 0 ? text.length : nl + 1];
};
export type CharKey = (typeof CHAR_KEYS)[number];

const same = (a: CharStyle, b: CharStyle) => CHAR_KEYS.every((k) => a[k] === b[k]);
const clean = (style: CharStyle): CharStyle => { const out: CharStyle = {}; for (const k of CHAR_KEYS) if (style[k] !== undefined) (out as Record<string, unknown>)[k] = style[k]; return out; };
const isEmpty = (style: CharStyle) => CHAR_KEYS.every((k) => style[k] === undefined);

/** Sorts, trims to the text, drops empty and unstyled runs, and joins neighbors that have the same style. */
export function normalizeRuns(runs: TextRun[] | undefined, length: number): TextRun[] | undefined {
  const sorted = (runs ?? []).map((r) => ({ from: Math.max(0, r.from), to: Math.min(length, r.to), style: clean(r.style) })).filter((r) => r.to > r.from && !isEmpty(r.style)).sort((a, b) => a.from - b.from);
  const out: TextRun[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && last.to >= r.from && same(last.style, r.style)) last.to = Math.max(last.to, r.to);
    else out.push({ ...r });
  }
  return out.length ? out : undefined;
}

/** The run style that applies at one character position. */
export function runAt(runs: TextRun[] | undefined, index: number): CharStyle | undefined {
  if (!runs) return undefined;
  let lo = 0, hi = runs.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1, r = runs[mid];
    if (index < r.from) hi = mid - 1; else if (index >= r.to) lo = mid + 1; else return r.style;
  }
  return undefined;
}

/** Applies a style change to the characters from `from` to `to`; a key set to undefined goes back to the text object's own value. */
export function applyStyle(runs: TextRun[] | undefined, from: number, to: number, change: CharStyle, length: number): TextRun[] | undefined {
  if (to <= from) return normalizeRuns(runs, length);
  const cuts = new Set<number>([0, length, from, to]);
  for (const r of runs ?? []) { cuts.add(r.from); cuts.add(r.to); }
  const points = [...cuts].filter((p) => p >= 0 && p <= length).sort((a, b) => a - b);
  const out: TextRun[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    let style: CharStyle = { ...(runAt(runs, a) ?? {}) };
    if (a >= from && b <= to) { style = { ...style, ...change }; for (const k of CHAR_KEYS) if (k in change && change[k] === undefined) delete style[k]; }
    out.push({ from: a, to: b, style });
  }
  return normalizeRuns(out, length);
}

/** Removes some settings from every run (used when a setting is applied to the whole text object). */
export function stripKeys(runs: TextRun[] | undefined, keys: string[], length: number): TextRun[] | undefined {
  if (!runs) return undefined;
  return normalizeRuns(runs.map((r) => { const style = { ...r.style }; for (const k of keys) delete (style as Record<string, unknown>)[k]; return { ...r, style }; }), length);
}

/** Moves the runs along with an edit to the text: what was typed or removed is found by comparing before and after. New characters take the style of the character before them. */
export function remapRuns(before: string, after: string, runs: TextRun[] | undefined): TextRun[] | undefined {
  if (!runs?.length || before === after) return runs;
  let p = 0;
  const max = Math.min(before.length, after.length);
  while (p < max && before[p] === after[p]) p++;
  let s = 0;
  while (s < max - p && before[before.length - 1 - s] === after[after.length - 1 - s]) s++;
  const removedEnd = before.length - s, inserted = after.length - s - p, delta = after.length - before.length;
  // Where an old boundary lands. Typing at the end of a styled stretch continues it; typing at its start does not.
  const place = (x: number, isEnd: boolean) => (x < p ? x : x >= removedEnd ? x + delta : isEnd ? p : p + inserted);
  return normalizeRuns(runs.map((r) => ({ ...r, from: place(r.from, false), to: place(r.to, true) })), after.length);
}

/** What the selected characters look like: values shared by all of them, and the settings that differ ("mixed"). Unstyled stretches use the text object's own values. */
export function selectionStyle(item: DesignItem, from: number, to: number): { style: CharStyle; mixed: Set<string> } {
  const base: CharStyle = { fontFamily: item.fontFamily, fontSize: item.fontSize ?? 12, color: item.color ?? DESIGN.ink, weight: item.weight ?? 500, italic: !!item.italic, underline: !!item.underline, letterSpacing: item.letterSpacing ?? 0, caps: !!item.caps, align: item.align ?? "left", lineHeight: item.lineHeight ?? 1.2 };
  const cuts = new Set<number>([from, to]);
  for (const r of item.runs ?? []) { if (r.from > from && r.from < to) cuts.add(r.from); if (r.to > from && r.to < to) cuts.add(r.to); }
  const points = [...cuts].sort((a, b) => a - b);
  const pieces: CharStyle[] = [];
  for (let i = 0; i < points.length - 1; i++) pieces.push({ ...base, ...(runAt(item.runs, points[i]) ?? {}) });
  if (!pieces.length) pieces.push(base);
  const style: CharStyle = {}, mixed = new Set<string>();
  for (const k of CHAR_KEYS) {
    const first = pieces[0][k];
    if (pieces.every((p) => p[k] === first)) (style as Record<string, unknown>)[k] = first; else mixed.add(k);
  }
  return { style, mixed };
}
