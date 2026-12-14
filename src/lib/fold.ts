import type { Placement, Sheet } from "../types";
import { footprint, placementsOf } from "./placements";

/** How a page folds: like a book (side), upward (top), or standing up like a place card (tent). */
export type Fold = NonNullable<Sheet["fold"]>;

export const FOLDS: { id: Fold | ""; label: string; detail: string }[] = [
  { id: "", label: "No fold", detail: "A flat page" },
  { id: "side", label: "Side fold", detail: "Opens like a book" },
  { id: "top", label: "Top fold", detail: "Opens upward" },
  { id: "tent", label: "Tent", detail: "Stands up like a place card" },
];

/** A fold line across the whole page: vertical at `at` inches from the left, or horizontal at `at` inches from the top. */
export type FoldLine = { orient: "v" | "h"; at: number };

const distinct = (values: number[]) => [...new Set(values.map((v) => Number(v.toFixed(3))))].sort((a, b) => a - b);

/** The fold lines of a page: one between each pair of neighboring panels (columns for a side fold, rows for a top fold or tent). */
export function foldLines(sheet: Sheet, w: number, h: number): FoldLine[] {
  if (!sheet.fold) return [];
  const list = placementsOf(sheet, w, h);
  const vertical = sheet.fold === "side";
  const starts = distinct(list.map((p) => (vertical ? p.x : p.y)));
  const out: FoldLine[] = [];
  for (let k = 0; k + 1 < starts.length; k += 2) {
    const first = list.find((p) => Math.abs((vertical ? p.x : p.y) - starts[k]) < 0.001)!;
    const size = vertical ? footprint(first, w, h).w : footprint(first, w, h).h;
    out.push({ orient: vertical ? "v" : "h", at: Number(((starts[k] + size + starts[k + 1]) / 2).toFixed(3)) });
  }
  return out;
}

/** One panel in a folded view. */
export type FoldFace = { variantId?: string };
/** One figure in the Mockup: a closed piece (one face), an opened one (two faces), or a tent (a face with the other side behind it). */
export type FoldView = { id: string; label: string; shape: "closed" | "open" | "tent"; faces: FoldFace[]; /** For a closed side fold, which edge the spine is on. */ spine?: "left" | "right" | "top"; /** For a tent: which side stands behind. */ behind?: FoldFace };

const panelsFor = (sheet: Sheet, w: number, h: number, number: number): Placement[] => {
  const list = placementsOf(sheet, w, h);
  const same = list.filter((p) => Math.round(p.number) === number);
  const pick = same.length ? same : list.filter((p) => Math.round(p.number) === Math.min(...list.map((q) => Math.round(q.number))));
  const key = sheet.fold === "side" ? (p: Placement) => p.x : (p: Placement) => p.y;
  return [...pick].sort((a, b) => key(a) - key(b));
};

/**
 * The views a folded piece shows in the Mockup, from the page designs of the print plan (in order) and the record number on the
 * sheet. The first page with a fold is the outside; the next one, if it folds the same way, is the inside.
 */
export function foldViews(pages: Sheet[], w: number, h: number, number: number): { fold: Fold; views: FoldView[] } | null {
  const at = pages.findIndex((s) => s.fold);
  if (at < 0) return null;
  const fold = pages[at].fold!;
  const outside = panelsFor(pages[at], w, h, number);
  if (!outside.length) return null;
  const face = (p: Placement | undefined): FoldFace => ({ variantId: p?.variantId });
  if (fold === "tent") {
    const [a, b] = outside;
    const views: FoldView[] = [{ id: "front", label: "Front", shape: "tent", faces: [face(a)], behind: b ? face(b) : undefined }];
    if (b) views.push({ id: "back", label: "Back", shape: "tent", faces: [face(b)], behind: face(a) });
    return { fold, views };
  }
  const inside = pages.slice(at + 1).find((s) => s.fold === fold);
  const inner = inside ? panelsFor(inside, w, h, number) : [];
  // Side fold: the panel on the right is the front, on the left the back. Top fold: the lower panel is the front, the upper the back.
  const front = outside[outside.length - 1], back = outside.length > 1 ? outside[0] : undefined;
  const spine = fold === "side" ? "left" : "top";
  const views: FoldView[] = [{ id: "front", label: "Front", shape: "closed", faces: [face(front)], spine }];
  if (inner.length) views.push({ id: "inside", label: "Inside", shape: "open", faces: inner.map(face) });
  if (back) views.push({ id: "back", label: "Back", shape: "closed", faces: [face(back)], spine: fold === "side" ? "right" : "top" });
  return { fold, views };
}
