import type { Placement, Sheet } from "../types";

/** Reading order: top to bottom, then left to right (cards within 0.05″ of the same height count as one row). */
export function readingOrder<T extends { x: number; y: number }>(list: T[]): T[] {
  return [...list].sort((a, b) => (Math.abs(a.y - b.y) > 0.05 ? a.y - b.y : a.x - b.x));
}

/** The cards a columns-and-rows grid describes. Numbers follow the sheet's "one record per sheet" / "each card a new record" setting. */
export function gridPlacements(sheet: Sheet, w: number, h: number): Placement[] {
  const out: Placement[] = [];
  for (let r = 0; r < sheet.rows; r++) for (let c = 0; c < sheet.columns; c++) {
    const i = sheet.fillOrder === "columns" ? c * sheet.rows + r : r * sheet.columns + c;
    out.push({ id: `g${i}`, x: Number((sheet.marginX + c * (w + sheet.gapX)).toFixed(4)), y: Number((sheet.marginY + r * (h + sheet.gapY)).toFixed(4)), number: sheet.repeatMode === "same" ? 1 : i + 1 });
  }
  return out;
}

/** The space a card takes on the page: the template size, swapped when it is turned a quarter. */
export const footprint = (p: Placement, w: number, h: number) => (p.rotation === 90 || p.rotation === 270 ? { w: h, h: w } : { w, h });

export const isCustomLayout = (sheet: Sheet) => !!sheet.placements;
/** Every card on a page, whether it came from the grid or was placed by hand. */
export const placementsOf = (sheet: Sheet, w: number, h: number): Placement[] => (sheet.placements ?? gridPlacements(sheet, w, h));

/** How many different records one sheet shows, and which rank (1, 2, 3…) each number has once gaps are closed up. */
export function numbering(list: Placement[]) {
  const distinct = [...new Set(list.map((p) => Math.max(1, Math.round(p.number))))].sort((a, b) => a - b);
  const rank = new Map(distinct.map((n, i) => [n, i + 1]));
  return { perSheet: Math.max(1, distinct.length), rankOf: (p: Placement) => rank.get(Math.max(1, Math.round(p.number))) ?? 1 };
}

/** The index of the record a card shows on a sheet whose first record is `base` (0-based); may be past the end of the data. */
export const recordAt = (list: Placement[], p: Placement, base: number): number => base + numbering(list).rankOf(p) - 1;

/** How the numbers are arranged: every card the same record, each card its own (in reading order), or something else. */
export function numberingMode(list: Placement[]): "same" | "each" | "custom" {
  if (list.length && list.every((p) => p.number === 1)) return "same";
  const ordered = readingOrder(list);
  return ordered.every((p, i) => p.number === i + 1) ? "each" : "custom";
}

/** Renumbers every card: all 1, or 1, 2, 3… in reading order. */
export function renumber(list: Placement[], mode: "same" | "each"): Placement[] {
  if (mode === "same") return list.map((p) => ({ ...p, number: 1 }));
  const order = new Map(readingOrder(list).map((p, i) => [p.id, i + 1]));
  return list.map((p) => ({ ...p, number: order.get(p.id) ?? p.number }));
}

/** Cards in the order their records come: by number, then by reading order. Used to draw the order arrows. */
export const sequence = (list: Placement[]): Placement[] => {
  const order = new Map(readingOrder(list).map((p, i) => [p.id, i]));
  return [...list].sort((a, b) => a.number - b.number || (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
};

/** The next empty spot for a card of this size: first free grid position in reading order, or the page corner. */
export function freeSpot(list: Placement[], w: number, h: number, pageW: number, pageH: number, step = 0.25): { x: number; y: number } {
  const hits = (x: number, y: number) => list.some((p) => { const f = footprint(p, w, h); return x < p.x + f.w - 0.01 && x + w > p.x + 0.01 && y < p.y + f.h - 0.01 && y + h > p.y + 0.01; });
  for (let y = 0; y + h <= pageH + 1e-6; y += step) for (let x = 0; x + w <= pageW + 1e-6; x += step) if (!hits(x, y)) return { x: Number(x.toFixed(3)), y: Number(y.toFixed(3)) };
  return { x: 0, y: 0 };
}

/**
 * Crop marks sit in the page margins, in line with every card edge, so they never touch the artwork. Coordinates are in inches.
 */
export function cropMarkLines(list: Placement[], w: number, h: number, pageW: number, pageH: number): [number, number, number, number][] {
  if (!list.length) return [];
  const out: [number, number, number, number][] = [];
  const offset = 0.04;
  const fp = list.map((p) => ({ p, f: footprint(p, w, h) }));
  const xs = [...new Set(fp.flatMap(({ p, f }) => [p.x, p.x + f.w]))], ys = [...new Set(fp.flatMap(({ p, f }) => [p.y, p.y + f.h]))];
  const gridLeft = Math.min(...list.map((p) => p.x)), gridTop = Math.min(...list.map((p) => p.y));
  const gridRight = Math.max(...fp.map(({ p, f }) => p.x + f.w)), gridBottom = Math.max(...fp.map(({ p, f }) => p.y + f.h));
  const room = (space: number) => Math.min(0.15, Math.max(0, space - offset - 0.02));
  const top = room(gridTop), left = room(gridLeft), bottom = room(pageH - gridBottom), right = room(pageW - gridRight);
  for (const x of xs) {
    if (top > 0) out.push([x, gridTop - offset - top, x, gridTop - offset]);
    if (bottom > 0) out.push([x, gridBottom + offset, x, gridBottom + offset + bottom]);
  }
  for (const y of ys) {
    if (left > 0) out.push([gridLeft - offset - left, y, gridLeft - offset, y]);
    if (right > 0) out.push([gridRight + offset, y, gridRight + offset + right, y]);
  }
  return out;
}

// ── Changes to the cards on a page design, as pure functions of the card list ──

const round3 = (n: number) => Number(n.toFixed(3));
const clampTo = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export const moveCardIn = (list: Placement[], id: string, x: number, y: number): Placement[] => list.map((c) => (c.id === id ? { ...c, x, y } : c));

export const numberCardIn = (list: Placement[], id: string, number: number): Placement[] =>
  list.map((c) => (c.id === id ? { ...c, number: Math.max(1, Math.round(number)) } : c));

export const templateOfCardIn = (list: Placement[], id: string, variantId: string | undefined): Placement[] => list.map((c) => (c.id === id ? { ...c, variantId } : c));

/** The CSS transform that turns and/or mirrors a card (mirror first, then the turn), or "" when it is neither. */
export const cardTransform = (p: Pick<Placement, "rotation" | "mirror">) => [p.rotation ? `rotate(${p.rotation}deg)` : "", p.mirror ? "scaleX(-1)" : ""].filter(Boolean).join(" ");

export const mirrorCardIn = (list: Placement[], id: string, mirror: boolean): Placement[] => list.map((c) => (c.id === id ? { ...c, mirror: mirror || undefined } : c));

/** Turns a card by a quarter (or sets its rotation), keeping its center where it is and the card on the page. */
export function rotateCardIn(list: Placement[], id: string, turn: number | "next", card: { w: number; h: number }, page: { pageWidth: number; pageHeight: number }): Placement[] {
  return list.map((c) => {
    if (c.id !== id) return c;
    const next = (turn === "next" ? ((c.rotation ?? 0) + 90) % 360 : turn) as 0 | 90 | 180 | 270;
    const was = footprint(c, card.w, card.h), now = footprint({ ...c, rotation: next }, card.w, card.h);
    const x = clampTo(c.x + (was.w - now.w) / 2, 0, Math.max(0, page.pageWidth - now.w)), y = clampTo(c.y + (was.h - now.h) / 2, 0, Math.max(0, page.pageHeight - now.h));
    return { ...c, rotation: next || undefined, x: round3(x), y: round3(y) };
  });
}

/** A new card, at `at` or the first free spot. Its record number is 1 when every card shows the same record, otherwise the next unused number. */
export function addCardTo(list: Placement[], card: { w: number; h: number }, page: { pageWidth: number; pageHeight: number }, id: string, variantId?: string, at?: { x: number; y: number }): Placement[] {
  const spot = at ?? freeSpot(list, card.w, card.h, page.pageWidth, page.pageHeight);
  const number = numberingMode(list) === "same" ? 1 : Math.max(0, ...list.map((c) => c.number)) + 1;
  return [...list, { id, x: spot.x, y: spot.y, number, variantId }];
}

/** A copy of a card, nudged down and right, with a new id. */
export function duplicateCardIn(list: Placement[], id: string, copyId: string): Placement[] {
  const from = list.find((c) => c.id === id);
  return from ? [...list, { ...from, id: copyId, x: round3(from.x + 0.2), y: round3(from.y + 0.2) }] : list;
}

/** Removes a card; a page always keeps at least one. */
export const removeCardFrom = (list: Placement[], id: string): Placement[] => (list.length > 1 ? list.filter((c) => c.id !== id) : list);

/**
 * Gives every card a template from a repeating series, in reading order: `[{A, 2}, {B, 1}]` makes A, A, B, A, A, B… across the sheet.
 * With `same`, every card is also numbered 1, so each sheet is the same set of designs (no records needed).
 */
export function fillWithSeries(list: Placement[], series: { variantId: string; count: number }[], same: boolean): Placement[] {
  const cycle = series.flatMap((s) => Array.from({ length: Math.max(0, Math.round(s.count)) }, () => s.variantId));
  if (!cycle.length) return list;
  const order = new Map(readingOrder(list).map((p, i) => [p.id, i]));
  return list.map((p) => ({ ...p, variantId: cycle[(order.get(p.id) ?? 0) % cycle.length], ...(same ? { number: 1 } : {}) }));
}

/** The most cards that fit on the page as a grid (using the sheet's margins and spacing), as columns and rows. */
export function fitGrid(sheet: Pick<Sheet, "pageWidth" | "pageHeight" | "marginX" | "marginY" | "gapX" | "gapY">, w: number, h: number): { columns: number; rows: number } {
  const across = (room: number, size: number, gap: number) => Math.max(1, Math.floor((room + gap + 1e-6) / (size + gap)));
  return { columns: across(sheet.pageWidth - sheet.marginX * 2, w, sheet.gapX), rows: across(sheet.pageHeight - sheet.marginY * 2, h, sheet.gapY) };
}

/** The space between cards that spreads `count` cards of `size` evenly across `room` (the page minus its margins). */
export const spreadGap = (room: number, size: number, count: number): number => (count > 1 ? Math.max(0, Number(((room - count * size) / (count - 1)).toFixed(3))) : 0);

/**
 * Packs cards of different sizes onto sheets, in order. Down the columns (the default): each card goes under the last one; a column is as
 * wide as its widest card, and the next column starts when the page is full. Across the rows: each row is as tall as its tallest card, and
 * the next row starts when the row is full. `sheet.columns` is the most cards across (or the most columns). Cards are numbered 1, 2, 3… per sheet.
 */
export function flowPack(sizes: { w: number; h: number }[], sheet: Pick<Sheet, "pageWidth" | "pageHeight" | "columns" | "marginX" | "marginY" | "gapX" | "gapY" | "fillOrder">): { count: number; cards: Placement[] }[] {
  const cap = Math.max(1, sheet.columns), bottom = sheet.pageHeight - sheet.marginY, right = sheet.pageWidth - sheet.marginX, eps = 0.0005;
  const sheets: { count: number; cards: Placement[] }[] = [];
  let cur: Placement[] = [];
  const put = (x: number, y: number, size: { w: number; h: number }) => cur.push({ id: `f${sheets.length}-${cur.length}`, x: Number(x.toFixed(4)), y: Number(y.toFixed(4)), w: size.w, h: size.h, number: cur.length + 1 });
  const flush = () => { if (cur.length) sheets.push({ count: cur.length, cards: cur }); cur = []; };
  if (sheet.fillOrder === "rows") {
    let x = sheet.marginX, y = sheet.marginY, rowH = 0, inRow = 0;
    for (const size of sizes) {
      if (inRow > 0 && (inRow >= cap || x + size.w > right + eps)) { y += rowH + sheet.gapY; x = sheet.marginX; rowH = 0; inRow = 0; }
      if (cur.length && y + size.h > bottom + eps) { flush(); y = sheet.marginY; x = sheet.marginX; rowH = 0; inRow = 0; }
      put(x, y, size);
      x += size.w + sheet.gapX; rowH = Math.max(rowH, size.h); inRow++;
    }
  } else {
    // Columns first. A column's width is known only once it is full, so cards are gathered per column and placed when it closes.
    let colX = sheet.marginX, y = sheet.marginY, colW = 0, col: { w: number; h: number }[] = [], cols = 0, colTop: number[] = [];
    const closeColumn = () => { col.forEach((c, k) => put(colX, colTop[k], c)); colX += colW + sheet.gapX; col = []; colTop = []; colW = 0; cols++; y = sheet.marginY; };
    for (const size of sizes) {
      if (col.length && y + size.h > bottom + eps) closeColumn();
      if (cols > 0 && (cols >= cap || (!col.length && colX + size.w > right + eps))) { flush(); colX = sheet.marginX; cols = 0; }
      colTop.push(y); col.push(size); colW = Math.max(colW, size.w);
      y += size.h + sheet.gapY;
    }
    if (col.length) closeColumn();
  }
  flush();
  return sheets;
}
