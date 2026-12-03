import type { Doc } from "./document";
import type { Sheet } from "../types";
import { footprint, placementsOf } from "./placements";
import { perSheetOf } from "./packet";
import { uid } from "./data";

/** Page designs (the sheets a print run uses) as pure changes to the document. Each returns the new document. */

export const newPageId = () => `p${uid().slice(0, 6)}`;

/** "Page 2", "Page 3"… the first name not taken. */
export function nextPageName(existing: string[], base: string): string {
  const names = new Set(existing);
  let n = 2;
  while (names.has(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

/** Every page design shares one paper size: a print job can't mix paper sources. */
export const withPaperSize = (d: Doc, pageWidth: number, pageHeight: number): Doc =>
  ({ ...d, sheets: Object.fromEntries(Object.entries(d.sheets).map(([id, s]) => [id, { ...s, pageWidth, pageHeight }])) });

/** Adds a page design (a copy of `from`) and, unless `step` is false, makes it print after the others. */
export const withPage = (d: Doc, page: { id: string; name: string; from: Sheet; step?: boolean }): Doc => ({
  ...d, sheets: { ...d.sheets, [page.id]: { ...page.from } }, pages: [...d.pages, { id: page.id, name: page.name }],
  plan: page.step === false ? d.plan : { ...d.plan, steps: [...d.plan.steps, { id: uid(), pageId: page.id }] },
});

export const withPageName = (d: Doc, id: string, name: string): Doc => ({ ...d, pages: d.pages.map((p) => (p.id === id ? { ...p, name } : p)) });

/** Removes a page design and its steps in the print plan. The first page holds shared settings and cannot be removed. */
export function withoutPage(d: Doc, id: string): Doc {
  if (d.pages.length < 2 || d.pages[0].id === id) return d;
  const { [id]: _gone, ...rest } = d.sheets;
  const steps = d.plan.steps.filter((s) => s.pageId !== id);
  return { ...d, sheets: rest, pages: d.pages.filter((p) => p.id !== id), plan: { ...d.plan, steps: steps.length ? steps : [{ id: uid(), pageId: d.pages[0].id }] } };
}

/**
 * The back of a page for double-sided printing: the same cards mirrored side to side (flip on the long edge), printed right after
 * the front, one back for each front.
 */
export function withBackSide(d: Doc, frontId: string, backId: string): Doc {
  const front = d.sheets[frontId];
  if (!front) return d;
  const { width, height } = d.template;
  const cards = placementsOf(front, width, height).map((c) => {
    const f = footprint(c, width, height);
    return { ...c, id: uid(), x: Number(Math.max(0, front.pageWidth - c.x - f.w).toFixed(3)) };
  });
  const frontName = d.pages.find((p) => p.id === frontId)?.name ?? "Page";
  const perFront = perSheetOf(front, width, height);
  const at = d.plan.steps.findIndex((s) => s.pageId === frontId);
  const steps = [...d.plan.steps];
  steps.splice(at < 0 ? steps.length : at + 1, 0, { id: uid(), pageId: backId });
  return {
    ...d, sheets: { ...d.sheets, [backId]: { ...front, placements: cards } }, pages: [...d.pages, { id: backId, name: `${frontName} (back)` }],
    plan: { group: d.plan.group > 0 ? d.plan.group : perFront, steps },
  };
}
