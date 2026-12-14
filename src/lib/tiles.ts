import type { Sheet } from "../types";

/** Tiled printing: one large design cut into pages, each page showing one window of it, with a little overlap to line pages up. */
export type TileSpec = { overlap: number; /** Corner ticks and overlap guides on each page (on unless false). */ marks?: boolean };

export const DEFAULT_TILE: TileSpec = { overlap: 0.25, marks: true };

export type TileGrid = {
  cols: number; rows: number; count: number;
  /** The printable area of one page (inches): the page less its margins. */
  areaW: number; areaH: number;
  /** How far each tile moves over the design: the area less the overlap. */
  stepX: number; stepY: number;
  overlap: number;
};

/** How a design of W by H inches is cut into pages of this sheet's size and margins. */
export function tileGrid(sheet: Pick<Sheet, "pageWidth" | "pageHeight" | "marginX" | "marginY" | "tile">, W: number, H: number): TileGrid {
  const areaW = Math.max(0.5, sheet.pageWidth - 2 * sheet.marginX);
  const areaH = Math.max(0.5, sheet.pageHeight - 2 * sheet.marginY);
  const overlap = Math.max(0, Math.min(sheet.tile?.overlap ?? 0, Math.min(areaW, areaH) - 0.25));
  const stepX = areaW - overlap, stepY = areaH - overlap;
  const n = (size: number, area: number, step: number) => (size <= area + 1e-6 ? 1 : Math.ceil((size - area) / step - 1e-6) + 1);
  const cols = n(W, areaW, stepX), rows = n(H, areaH, stepY);
  return { cols, rows, count: cols * rows, areaW, areaH, stepX, stepY, overlap };
}

/** One tile (0-based, left to right then top to bottom): its place in the grid, where its window starts on the design, and how big it is. */
export function tileWindow(sheet: Parameters<typeof tileGrid>[0], W: number, H: number, index: number) {
  const g = tileGrid(sheet, W, H);
  const i = Math.max(0, Math.min(g.count - 1, Math.round(index)));
  const col = i % g.cols, row = Math.floor(i / g.cols);
  const x = col * g.stepX, y = row * g.stepY;
  return { ...g, index: i, col, row, x, y, w: Math.min(g.areaW, W - x), h: Math.min(g.areaH, H - y) };
}
