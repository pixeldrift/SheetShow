import type { DesignItem } from "../types";
import { PX_PER_IN } from "./data";
import { paddingsOf } from "./shape";
import { fontStack } from "./fonts";

let context: CanvasRenderingContext2D | null = null;
const measure = () => (context ??= document.createElement("canvas").getContext("2d")!);

export const fontSizePx = (item: DesignItem) => (item.fontSize ?? 12) * PX_PER_IN / 72;
/** Tracking in px for this item. */
export const spacingPx = (item: DesignItem) => ((item.letterSpacing ?? 0) / 1000) * fontSizePx(item);
/** Width (px) of a run of text as drawn: the measured glyphs plus the tracking between letters. */
const widthOf = (ctx: CanvasRenderingContext2D, text: string, item: DesignItem) => {
  (ctx as CanvasRenderingContext2D & { fontKerning?: string }).fontKerning = item.kerning === false ? "none" : "auto";
  return ctx.measureText(text).width + text.length * spacingPx(item);
};
export const cssFont = (item: DesignItem) => `${item.italic ? "italic " : ""}${item.weight ?? 500} ${fontSizePx(item)}px ${fontStack(item.fontFamily)}`;

/** Widths of single words, remembered: a long text repeats most of its words and measuring is the slow part. */
const wordWidths = new Map<string, number>();
const lineCache = new Map<string, string[]>();
const fontKeyOf = (item: DesignItem) => `${cssFont(item)}|${item.kerning === false ? "n" : "a"}|${item.letterSpacing ?? 0}`;

/**
 * Splits text into lines: explicit line breaks always, plus greedy word wrapping to maxWidth (px) when enabled.
 * Each word is measured once (and remembered) and the line's width is the sum of its words; only when a line is within a
 * hair of the limit is it measured whole, so long documents lay out quickly yet break exactly where a real measure would.
 */
export function layoutLines(text: string, item: DesignItem, maxWidth: number): string[] {
  if (item.wrap === false) return text.split(/\r?\n/);
  const fontKey = fontKeyOf(item);
  const cacheKey = `${fontKey}|${Math.round(maxWidth * 10)}|${text}`;
  const hit = lineCache.get(cacheKey);
  if (hit) return hit;
  const ctx = measure();
  ctx.font = cssFont(item);
  const wordWidth = (word: string) => {
    const key = `${fontKey}\u0001${word}`;
    let w = wordWidths.get(key);
    if (w === undefined) { w = widthOf(ctx, word, item); if (wordWidths.size > 60000) wordWidths.clear(); wordWidths.set(key, w); }
    return w;
  };
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    let line = "", lineW = 0;
    for (const word of paragraph.split(/(\s+)/)) {
      if (word === "") continue;
      const w = wordWidth(word);
      const blank = !word.trim();
      if (blank || !line) { line += word; lineW += w; continue; }
      let candidateW = lineW + w;
      if (Math.abs(candidateW - maxWidth) < maxWidth * 0.015) candidateW = widthOf(ctx, (line + word).trimEnd(), item); // close call: measure it for real
      if (candidateW > maxWidth) { lines.push(line.trimEnd()); line = word.trimStart(); lineW = wordWidth(line); }
      else { line += word; lineW = candidateW; }
    }
    lines.push(line.trimEnd());
  }
  if (lineCache.size > 400) lineCache.clear();
  lineCache.set(cacheKey, lines);
  return lines;
}

const widest = (lines: string[], item: DesignItem) => {
  const ctx = measure();
  ctx.font = cssFont(item);
  return Math.max(0, ...lines.map((line) => widthOf(ctx, line, item)));
};

/** Height (px) the given lines need, measured the way CSS does: lines × font size × line height. */
export const textHeight = (lineCount: number, fontPx: number, lineHeight = 1.2) => lineCount * fontPx * lineHeight;

export type TextIssue = "spill" | "truncated";
export type TextLayout = {
  /** The item with its final font size (after any auto-fit). */
  item: DesignItem;
  lines: string[];
  fontPx: number;
  /** Height the text wants, px. */
  needH: number;
  /** null when it fits. "spill" runs past the box; "truncated" was cut off with an ellipsis. */
  issue: TextIssue | null;
  /** A shrinking mode reached its minimum size and the text still doesn't fit. */
  atMin: boolean;
  /** Width (px) of the longest line as drawn. */
  textW: number;
};

const TOL = 0.5;
const sizeCache = new Map<string, { size: number; atMin: boolean }>();

/** Shortens text to the box: as many lines as fit, with the last one ending in "…"; over-wide lines are trimmed too. */
function truncate(lines: string[], item: DesignItem, w: number, h: number, ignoreHeight: boolean, mark = true): string[] {
  const fontPx = fontSizePx(item), lh = item.lineHeight ?? 1.2;
  let keep = lines.length;
  if (!ignoreHeight) while (keep > 1 && textHeight(keep, fontPx, lh) > h + TOL) keep--;
  const ctx = measure();
  ctx.font = cssFont(item);
  const ellipsize = (line: string) => {
    if (widthOf(ctx, line, item) <= w + TOL) return line;
    let text = line.trimEnd();
    const dots = mark ? "…" : "";
    while (text.length > 1 && widthOf(ctx, text + dots, item) > w) text = text.slice(0, -1).trimEnd();
    return text + dots;
  };
  const out = lines.slice(0, keep).map((line, i) => (mark && i === keep - 1 && keep < lines.length ? ellipsize(line + " …") : ellipsize(line)));
  return out;
}

/**
 * Lays text out in a w × h (px) box and decides what happens when it doesn't fit.
 * Auto-fit modes pick the largest size that fits (never below the minimum); "overflow" decides what to do if it still won't.
 */
export function layoutText(source: DesignItem, text: string, outerW: number, outerH: number): TextLayout {
  // The same text is laid out again and again (every redraw, and once per record by the text-fit check), so the answer is remembered.
  const key = [text, outerW.toFixed(2), outerH.toFixed(2), source.fontSize, source.fontFamily, source.weight, source.italic, source.letterSpacing, source.kerning, source.lineHeight, source.wrap, source.autoFit, source.minFontSize, source.overflow, paddingsOf(source).join(",")].join("\u0001");
  const hit = layoutCache.get(key);
  if (hit) return { ...hit.layout, item: { ...source, fontSize: hit.fontSize, wrap: hit.wrap } };
  const layout = computeLayout(source, text, outerW, outerH);
  if (layoutCache.size > 600) layoutCache.clear();
  layoutCache.set(key, { layout, fontSize: layout.item.fontSize, wrap: layout.item.wrap });
  return layout;
}
const layoutCache = new Map<string, { layout: TextLayout; fontSize: number | undefined; wrap: boolean | undefined }>();

function computeLayout(source: DesignItem, text: string, outerW: number, outerH: number): TextLayout {
  // Padding insets the text from its box (a text box with a background): lay out in the inner area, report the outer height.
  const [pt, pr, pb, pl] = paddingsOf(source).map((v) => v * PX_PER_IN);
  const w = Math.max(8, outerW - pl - pr), h = Math.max(8, outerH - pt - pb);
  const mode = source.autoFit ?? "off";
  const lh = source.lineHeight ?? 1.2;
  let item: DesignItem = mode === "width" ? { ...source, wrap: false } : source;
  let atMin = false;
  if (mode !== "off") {
    const min = Math.max(2, source.minFontSize ?? 4);
    const max = Math.max(min, mode === "fit" ? 300 : (source.fontSize ?? 12));
    const key = [text, mode, min, max, item.fontFamily, item.weight, item.italic, item.letterSpacing, item.kerning, lh, Math.round(w), Math.round(h)].join("|");
    let found = sizeCache.get(key);
    if (!found) {
      const fits = (pt: number) => {
        const trial = { ...item, fontSize: pt };
        const lines = layoutLines(text, trial, w);
        const wideEnough = widest(lines, trial) <= w + TOL;
        return mode === "width" ? wideEnough : wideEnough && textHeight(lines.length, fontSizePx(trial), lh) <= h + TOL;
      };
      let size: number;
      if (fits(max)) size = max;
      else if (!fits(min)) { size = min; atMin = true; }
      else { let lo = min, hi = max; for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; } size = lo; }
      // Round down: rounding up could push a snug fit a pixel or two past the box and report a false overflow.
      found = { size: Math.max(min, Math.floor(size * 10) / 10), atMin: size === min && atMin };
      if (sizeCache.size > 4000) sizeCache.clear();
      sizeCache.set(key, found);
    }
    item = { ...item, fontSize: found.size };
    atMin = found.atMin;
  }
  let lines = layoutLines(text, item, w);
  const fontPx = fontSizePx(item);
  const needH = textHeight(lines.length, fontPx, lh);
  const tooWide = widest(lines, item) > w + TOL;
  const tooTall = mode !== "width" && needH > h + Math.max(TOL, fontPx * 0.2); // a fifth of a line past the box is only the line spacing, not an overflow
  let issue: TextIssue | null = null;
  if (tooWide || tooTall) {
    if (source.overflow === "truncate" || source.overflow === "cut") { lines = truncate(lines, item, w, h, mode === "width", source.overflow === "truncate"); issue = "truncated"; }
    else if (source.overflow === "clip") issue = "truncated"; // drawn clipped at the box edge, so part of it is lost
    else issue = "spill";
  }
  return { item, lines, fontPx, needH: needH + pt + pb, issue, atMin, textW: widest(lines, item) };
}
