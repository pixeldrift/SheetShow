import type { DesignItem, RecordRow } from "../types";
import { isPlaceholderData, isPlaceholderDesign } from "./data";
import { applyMapping, boundFields, suggestMapping } from "./mapping";
import { tokenFields } from "./merge";

const norm = (k: string) => k.toLowerCase().replace(/[\s_]+/g, "_");

/**
 * What to do when new records arrive:
 * - "choose": real data is already here, so ask whether to replace, add or merge;
 * - "replace": the sample data is still there but the design is yours, so the new records take its place;
 * - "sample": only the built-in sample exists, so the records simply arrive and the untouched sample card adapts.
 */
export function decideIncoming(current: { records: RecordRow[]; items: DesignItem[] }): "choose" | "replace" | "sample" {
  if (!isPlaceholderData(current.records)) return "choose";
  if (!isPlaceholderDesign(current.items)) return "replace";
  return "sample";
}

/** Whether the design links to fields the incoming records lack, so the person should match them up first. */
export const needsFieldMatching = (items: DesignItem[], incoming: RecordRow[]): boolean => {
  const columns = new Set(Object.keys(incoming[0] ?? {}).map(norm));
  return boundFields(items).some((field) => !columns.has(norm(field)));
};

/**
 * The untouched sample design after a first import: its links are matched to the new columns and objects whose field has no
 * match are dropped. When fewer than two links match, nothing is worth keeping and every template becomes empty.
 */
export function adaptSampleDesign(templates: Record<string, DesignItem[]>, incoming: RecordRow[]): Record<string, DesignItem[]> {
  const bound = boundFields(Object.values(templates).flat());
  const suggestions = suggestMapping(bound, Object.keys(incoming[0] ?? {}));
  const mapping: Record<string, string | null> = Object.fromEntries(bound.map((f) => [f, suggestions[f].column]));
  const unmatched = new Set(bound.filter((f) => !mapping[f]));
  if (bound.length - unmatched.size < 2) return Object.fromEntries(Object.keys(templates).map((id) => [id, [] as DesignItem[]]));
  return Object.fromEntries(Object.entries(templates).map(([id, list]) => [
    id, applyMapping(list, mapping).filter((i) => !(i.field && unmatched.has(i.field)) && !(!i.field && tokenFields(i.text ?? "").some((f) => unmatched.has(f)))),
  ]));
}
