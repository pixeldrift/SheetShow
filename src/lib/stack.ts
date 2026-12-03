import { PX_PER_IN } from "./data";

/** Showing the sheets of a print run together: one at a time, in a scrolling column, or in a grid. */
export type PageView = "single" | "scroll" | "grid";

/** Inches between sheets. */
export const STACK_GAP = 0.35;

export type StackGeometry = { cols: number; rows: number; cellW: number; cellH: number; width: number; height: number };

/** The layout of all sheets: sheets may be different paper sizes, so each sits in a cell big enough for the largest. */
export function stackGeometry(view: PageView, pageCount: number, sheets: { pageWidth: number; pageHeight: number }[]): StackGeometry {
  const cols = view === "grid" ? (pageCount <= 1 ? 1 : pageCount <= 4 ? 2 : pageCount <= 9 ? 3 : 4) : 1;
  const rows = Math.ceil(pageCount / cols);
  const cellW = Math.max(...sheets.map((s) => s.pageWidth)), cellH = Math.max(...sheets.map((s) => s.pageHeight));
  return { cols, rows, cellW, cellH, width: cols * cellW + (cols - 1) * STACK_GAP, height: rows * cellH + (rows - 1) * STACK_GAP };
}

/** Where sheet k's cell starts (inches from the top left of the whole stack). */
export const pagePosition = (g: StackGeometry, k: number) => ({ x: (k % g.cols) * (g.cellW + STACK_GAP), y: Math.floor(k / g.cols) * (g.cellH + STACK_GAP) });

/** The pan that brings sheet k into view: its top near the top of the window when it is taller than the window, else its middle. */
export function panForPage(g: StackGeometry, k: number, zoom: number, pageCount: number, windowHeight: number): { x: number; y: number } {
  const scale = PX_PER_IN * zoom, pos = pagePosition(g, Math.max(0, Math.min(pageCount - 1, k)));
  const x = -(pos.x + g.cellW / 2 - g.width / 2) * scale;
  const tall = g.cellH * scale > windowHeight - 70;
  const y = tall ? 40 - windowHeight / 2 - (pos.y - g.height / 2) * scale : -(pos.y + g.cellH / 2 - g.height / 2) * scale;
  return { x, y };
}

/** In a scrolling column or grid: the sheet nearest the middle of the window. */
export function pageAtCenter(g: StackGeometry, pan: { x: number; y: number }, zoom: number, pageCount: number): number {
  const scale = PX_PER_IN * zoom;
  const cx = g.width / 2 - pan.x / scale, cy = g.height / 2 - pan.y / scale;
  const col = Math.max(0, Math.min(g.cols - 1, Math.floor(cx / (g.cellW + STACK_GAP))));
  const row = Math.max(0, Math.min(g.rows - 1, Math.floor(cy / (g.cellH + STACK_GAP))));
  return Math.min(pageCount - 1, row * g.cols + col);
}

/** The zoom that shows the whole thing (inches) in the window (px). A scrolling column fits the sheet's width only: you scroll for the rest. */
export function fitZoomFor(windowPx: { w: number; h: number }, sizeIn: { w: number; h: number }, widthOnly: boolean): number {
  const availW = Math.max(120, windowPx.w - 110), availH = Math.max(120, windowPx.h - 150);
  return Math.min(availW / (sizeIn.w * PX_PER_IN), widthOnly ? Infinity : availH / (sizeIn.h * PX_PER_IN));
}

/**
 * The smallest zoom depends on how big the thing is: a business card stops at `floor` (10%), but a 4 by 3 foot banner can go as
 * small as it takes to see all of it, and then half as small again.
 */
export const minZoomFor = (fit: number, floor: number): number => Math.max(0.005, Math.min(floor, fit * 0.5));
