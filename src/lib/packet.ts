import type { Plan, Sheet } from "../types";
import type { Placement } from "../types";
import { flowPack, numbering, placementsOf } from "./placements";
import { tileGrid } from "./tiles";

/** One printed sheet: which page design, and which records it shows (from `base`, up to but not past `limit`). */
export type SheetRef = { pageId: string; base: number; limit: number; group: number; /** For a tiled page: which tile of the design this sheet prints (0-based). */ tile?: number; /** For a page that flows by content: how many records this sheet holds, and where each card sits. */ count?: number; flow?: Placement[] };

export const defaultPlan = (firstPageId: string): Plan => ({ group: 0, steps: [{ id: "s1", pageId: firstPageId }] });

/** How many different records one sheet of this page design shows. */
export const perSheetOf = (sheet: Sheet, w: number, h: number) => sheet.tile ? 1 : numbering(placementsOf(sheet, w, h)).perSheet;

/**
 * Every sheet that prints, in order. Records go in packets of `plan.group` (all of them when 0); within a packet, each step prints
 * as many sheets of its page design as the packet's records need, so a letter (one record per sheet) prints once per person and a
 * badge sheet once per eight.
 */
export function buildSequence(plan: Plan, sheets: Record<string, Sheet>, w: number, h: number, recordCount: number, sizes?: { w: number; h: number }[]): SheetRef[] {
  const steps = plan.steps.filter((s) => sheets[s.pageId]);
  if (!steps.length) return [];
  const tiles = (id: string) => (sheets[id].tile ? tileGrid(sheets[id], w, h).count : 0);
  if (recordCount === 0) return tiles(steps[0].pageId) ? Array.from({ length: tiles(steps[0].pageId) }, (_, tile) => ({ pageId: steps[0].pageId, base: 0, limit: 0, group: 0, tile })) : [{ pageId: steps[0].pageId, base: 0, limit: 0, group: 0 }];
  const per = new Map(Object.entries(sheets).map(([id, s]) => [id, perSheetOf(s, w, h)]));
  const size = plan.group > 0 ? plan.group : recordCount;
  const out: SheetRef[] = [];
  for (let start = 0, packet = 0; start < recordCount; start += size, packet++) {
    const count = Math.min(size, recordCount - start);
    for (const step of steps) {
      if (step.when && !(packet + 1 >= step.when.start && (packet + 1 - step.when.start) % Math.max(1, step.when.every) === 0)) continue;
      const nt = tiles(step.pageId);
      if (nt) { for (let j = 0; j < count; j++) for (let tile = 0; tile < nt; tile++) out.push({ pageId: step.pageId, base: start + j, limit: start + count, group: packet, tile }); continue; }
      if (sheets[step.pageId].flow && sizes) {
        let at = start;
        for (const chunk of flowPack(sizes.slice(start, start + count), sheets[step.pageId])) { out.push({ pageId: step.pageId, base: at, limit: at + chunk.count, group: packet, count: chunk.count, flow: chunk.cards }); at += chunk.count; }
        continue;
      }
      const k = per.get(step.pageId) ?? 1;
      for (let j = 0; j < Math.ceil(count / k); j++) out.push({ pageId: step.pageId, base: start + j * k, limit: start + count, group: packet });
    }
  }
  return out.length ? out : [{ pageId: steps[0].pageId, base: 0, limit: recordCount, group: 0 }];
}

/** The first sheet that shows a record, or -1. */
export const sheetIndexOf = (seq: SheetRef[], recordIndex: number, perSheet: (pageId: string) => number): number =>
  seq.findIndex((s) => recordIndex >= s.base && recordIndex < Math.min(s.limit, s.base + (s.count ?? perSheet(s.pageId))));

/** One plain sentence about what will print, for the Output tab and the top of the page layout settings. */
export function describePlan(plan: Plan, pageName: (id: string) => string, sheetCount: number, recordCount: number): string {
  const names = plan.steps.map((s) => pageName(s.pageId));
  const sheets = `${sheetCount} ${sheetCount === 1 ? "sheet" : "sheets"}`;
  const people = `${recordCount} ${recordCount === 1 ? "record" : "records"}`;
  if (plan.steps.length === 1) return `Prints ${people} on ${sheets} · ${names[0]}`;
  if (plan.group === 1) return `Collated by record: ${names.join(", ")} for each record · ${sheets} in all`;
  if (plan.group > 1) return `Collated in sets of ${plan.group} records: ${names.join(", ")} · ${sheets} in all`;
  return `${names.join(", then ")}, each for all ${people} · ${sheets} in all`;
}
