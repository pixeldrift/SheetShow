import type { CharStyle, DesignItem } from "../types";
import { runAt } from "./runs";
import { PX_PER_IN } from "./data";
import { paddingsOf } from "./shape";
import { fontStack } from "./fonts";
import { DESIGN } from "./designColors";

let context: CanvasRenderingContext2D | null = null;
/**
 * Where text is measured. In a browser this is a canvas, so line breaks match what is drawn. With no document (server-side rendering,
 * tests) there is no font to measure, so widths are estimated from the font size: close enough to draw a preview, not exact for wrapping.
 */
const estimator = { font: "", fontKerning: "auto", measureText(text: string) { const px = Number(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1] ?? 16); return { width: text.length * px * 0.55 }; } };
const measure = () => (context ??= typeof document === "undefined" ? (estimator as unknown as CanvasRenderingContext2D) : document.createElement("canvas").getContext("2d")!);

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
  /** For text with character styles: each line as styled pieces. */
  rich?: RichLine[];
};

/** A stretch of one line drawn in one style. */
export type RichPiece = { text: string; style: ResolvedStyle; width: number };
export type ResolvedStyle = { fontFamily?: string; fontPx: number; weight: number; italic: boolean; underline: boolean; caps: boolean; color: string; spacing: number };
export type RichLine = { pieces: RichPiece[]; width: number; align: "left" | "center" | "right"; /** The largest type on the line, px. */ fontPx: number; /** Room the line takes, px. */ height: number };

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
export function layoutText(source: DesignItem, text: string, outerW: number, outerH: number, srcOf?: number[] | null): TextLayout {
  if (srcOf && source.runs?.length) return layoutRichCached(source, text, srcOf, outerW, outerH);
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


// ───────────────────────── Text with character styles ─────────────────────────

const resolveStyle = (item: DesignItem, run: CharStyle | undefined, scale: number): ResolvedStyle => ({
  fontFamily: run?.fontFamily ?? item.fontFamily,
  fontPx: ((run?.fontSize ?? item.fontSize ?? 12) * scale * PX_PER_IN) / 72,
  weight: run?.weight ?? item.weight ?? 500,
  italic: run?.italic ?? !!item.italic,
  underline: run?.underline ?? !!item.underline, caps: run?.caps ?? !!item.caps,
  color: run?.color ?? item.color ?? DESIGN.ink,
  spacing: (((run?.letterSpacing ?? item.letterSpacing ?? 0) / 1000) * ((run?.fontSize ?? item.fontSize ?? 12) * scale * PX_PER_IN)) / 72,
});
export const richFont = (s: ResolvedStyle) => `${s.italic ? "italic " : ""}${s.weight} ${s.fontPx}px ${fontStack(s.fontFamily)}`;
const pieceWidths = new Map<string, number>();
const pieceWidth = (text: string, s: ResolvedStyle, kerning: boolean) => {
  const key = `${richFont(s)}|${s.spacing.toFixed(3)}|${kerning ? "k" : "n"}|${text}`;
  let w = pieceWidths.get(key);
  if (w === undefined) {
    const ctx = measure();
    ctx.font = richFont(s);
    (ctx as CanvasRenderingContext2D & { fontKerning?: string }).fontKerning = kerning ? "auto" : "none";
    w = ctx.measureText(text).width + text.length * s.spacing;
    if (pieceWidths.size > 60000) pieceWidths.clear();
    pieceWidths.set(key, w);
  }
  return w;
};

type Token = { kind: "space" | "word" | "nl"; text: string; style: ResolvedStyle; para: CharStyle | undefined };

/** Wraps styled text into lines. Breaks happen only at spaces; a word whose letters are styled differently stays in one piece. */
function richLines(item: DesignItem, text: string, srcOf: number[], w: number, scale: number, wrap: boolean): RichLine[] {
  const kerning = item.kerning !== false;
  const base = resolveStyle(item, undefined, scale);
  const styles = new Map<CharStyle | undefined, ResolvedStyle>();
  const styleOf = (run: CharStyle | undefined) => { let r = styles.get(run); if (!r) { r = resolveStyle(item, run, scale); styles.set(run, r); } return r; };
  // 1. Tokens: words, spaces and line breaks, each in one style.
  const tokens: Token[] = [];
  let i = 0, atStart = true;
  while (i < text.length) {
    const ch = text[i];
    if (ch === "\n") { tokens.push({ kind: "nl", text: "\n", style: base, para: runAt(item.runs, srcOf[i]) }); i++; atStart = true; continue; }
    const run = runAt(item.runs, srcOf[i]);
    const para = atStart ? run : undefined;
    atStart = false;
    const kind: Token["kind"] = /\s/.test(ch) ? "space" : "word";
    let j = i + 1;
    while (j < text.length && text[j] !== "\n" && (/\s/.test(text[j]) ? "space" : "word") === kind && runAt(item.runs, srcOf[j]) === run) j++;
    const style = styleOf(run);
    tokens.push({ kind, text: style.caps ? text.slice(i, j).toUpperCase() : text.slice(i, j), style, para });
    i = j;
  }
  // 2. Lines: words that touch (no space between, even across a style change) move together.
  const lines: RichLine[] = [];
  let pieces: RichPiece[] = [], width = 0, hasWord = false;
  let paraStyle: CharStyle | undefined, newPara = true;
  const finish = () => {
    while (pieces.length && !pieces[pieces.length - 1].text.trim()) { width -= pieces[pieces.length - 1].width; pieces.pop(); }
    const merged: RichPiece[] = [];
    for (const p of pieces) { const last = merged[merged.length - 1]; if (last && last.style === p.style) { last.text += p.text; last.width += p.width; } else merged.push({ ...p }); }
    const fontPx = merged.length ? Math.max(...merged.map((p) => p.style.fontPx)) : base.fontPx;
    lines.push({ pieces: merged, width: Math.max(0, width), align: paraStyle?.align ?? item.align ?? "left", fontPx, height: fontPx * (paraStyle?.lineHeight ?? item.lineHeight ?? 1.2) });
    pieces = []; width = 0; hasWord = false;
  };
  for (let t = 0; t < tokens.length; t++) {
    const tok = tokens[t];
    if (newPara) { paraStyle = tok.para; newPara = false; }
    if (tok.kind === "nl") { finish(); newPara = true; continue; }
    if (tok.kind === "space") { if (hasWord || !lines.length || pieces.length === 0 && !wrap) { const pw = pieceWidth(tok.text, tok.style, kerning); pieces.push({ text: tok.text, style: tok.style, width: pw }); width += pw; } continue; }
    const group: Token[] = [tok];
    while (t + 1 < tokens.length && tokens[t + 1].kind === "word") group.push(tokens[++t]);
    const gw = group.reduce((n, g) => n + pieceWidth(g.text, g.style, kerning), 0);
    if (wrap && hasWord && width + gw > w) finish();
    for (const g of group) { const pw = pieceWidth(g.text, g.style, kerning); pieces.push({ text: g.text, style: g.style, width: pw }); width += pw; }
    hasWord = true;
  }
  finish();
  return lines;
}

const totalHeight = (lines: RichLine[]) => lines.reduce((n, l) => n + l.height, 0);

/** Cuts the last line short and ends it with "…" so it fits `w`. */
function ellipsizeRich(line: RichLine, w: number, mark: boolean, item: DesignItem): RichLine {
  const kerning = item.kerning !== false;
  const pieces = line.pieces.map((p) => ({ ...p }));
  const last = () => pieces[pieces.length - 1];
  const dotsStyle = last()?.style ?? resolveStyle(item, undefined, 1);
  const dots = mark ? "…" : "";
  const dotsW = dots ? pieceWidth(dots, dotsStyle, kerning) : 0;
  let width = pieces.reduce((n, p) => n + p.width, 0);
  while (pieces.length && width + dotsW > w) {
    const p = last();
    if (p.text.length <= 1) { width -= p.width; pieces.pop(); continue; }
    p.text = p.text.slice(0, -1).trimEnd();
    const nw = pieceWidth(p.text, p.style, kerning);
    width += nw - p.width; p.width = nw;
  }
  if (dots) pieces.push({ text: dots, style: dotsStyle, width: dotsW });
  return { ...line, pieces, width: width + dotsW };
}

const richCache = new Map<string, TextLayout>();
function layoutRichCached(source: DesignItem, text: string, srcOf: number[], outerW: number, outerH: number): TextLayout {
  const key = [text, source.text, JSON.stringify(source.runs), outerW.toFixed(2), outerH.toFixed(2), source.fontSize, source.fontFamily, source.weight, source.italic, source.letterSpacing, source.kerning, source.lineHeight, source.wrap, source.autoFit, source.minFontSize, source.overflow, source.underline, source.color, paddingsOf(source).join(",")].join("\u0001");
  const hit = richCache.get(key);
  if (hit) return hit;
  const layout = layoutRich(source, text, srcOf, outerW, outerH);
  if (richCache.size > 300) richCache.clear();
  richCache.set(key, layout);
  return layout;
}

function layoutRich(source: DesignItem, text: string, srcOf: number[], outerW: number, outerH: number): TextLayout {
  const [pt, pr, pb, pl] = paddingsOf(source).map((v) => v * PX_PER_IN);
  const w = Math.max(8, outerW - pl - pr), h = Math.max(8, outerH - pt - pb);
  const mode: string = source.autoFit ?? "off";
  const baseSize = source.fontSize ?? 12;
  const wrap = source.wrap !== false && mode !== "width";
  let scale = 1, atMin = false;
  const layout = (k: number) => richLines(source, text, srcOf, w, k, wrap);
  const widest = (lines: RichLine[]) => Math.max(0, ...lines.map((l) => l.width));
  if (mode !== "off") {
    const min = Math.max(2, source.minFontSize ?? 4), max = Math.max(min, mode === "fit" ? 300 : baseSize);
    const fits = (k: number) => { const lines = layout(k); return widest(lines) <= w + TOL && (mode === "width" || totalHeight(lines) <= h + TOL); };
    const kMin = min / baseSize, kMax = max / baseSize;
    if (fits(kMax)) scale = kMax;
    else if (!fits(kMin)) { scale = kMin; atMin = true; }
    else { let lo = kMin, hi = kMax; for (let n = 0; n < 12; n++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; } scale = lo; }
    scale = Math.floor(scale * baseSize * 10) / 10 / baseSize;
  }
  let lines = layout(scale);
  const needH = totalHeight(lines);
  const baseFontPx = (baseSize * scale * PX_PER_IN) / 72;
  const tooWide = widest(lines) > w + TOL;
  const tooTall = mode !== "width" && needH > h + Math.max(TOL, baseFontPx * 0.2);
  let issue: TextIssue | null = null;
  if (tooWide || tooTall) {
    if (source.overflow === "truncate" || source.overflow === "cut") {
      const mark = source.overflow === "truncate";
      let keep = lines.length;
      if (tooTall && mode !== "width") { let acc = 0; keep = 0; for (const l of lines) { if (keep > 0 && acc + l.height > h + TOL) break; acc += l.height; keep++; } }
      const cutShort = keep < lines.length;
      lines = lines.slice(0, keep).map((l, i) => (i === keep - 1 && cutShort ? ellipsizeRich(l, w, mark, source) : l.width > w + TOL ? ellipsizeRich(l, w, mark, source) : l));
      issue = "truncated";
    } else if (source.overflow === "clip") issue = "truncated";
    else issue = "spill";
  }
  return {
    item: { ...source, fontSize: baseSize * scale }, lines: lines.map((l) => l.pieces.map((p) => p.text).join("")), fontPx: baseFontPx,
    needH: totalHeight(lines) + pt + pb, issue, atMin, textW: widest(lines), rich: lines,
  };
}
