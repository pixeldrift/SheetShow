import type { DesignItem, Project, RecordRow } from "../types";
import type { FieldMap, RecordSource, ValidationIssue, ValidationReport } from "./types";
import { docFromProject, type Doc } from "../lib/document";
import { boundFields, suggestMapping } from "../lib/mapping";
import { ID } from "../lib/records";
import { PX_PER_IN, fieldDisplayName, uid } from "../lib/data";
import { instanceIssues } from "../lib/audit";

export type * from "./types";
export { docFromProject, projectFromDoc } from "../lib/document";
export type { Doc } from "../lib/document";
export { CardPreview, resolveRecord, type ImageSource } from "./render";
export { SheetView, type SheetViewProps } from "../components/SheetView";
export { PrintRun } from "../components/PrintRun";
export { buildSequence, defaultPlan, describePlan, type SheetRef } from "../lib/packet";
export type { InstanceSource } from "../lib/instances";

/**
 * The design engine's stable entry points. Each takes plain data and returns plain data, so a host never needs to
 * reproduce the editor's internal structures. The editor itself calls the same functions.
 */

/** A design document from a saved project (the .sheetshow file's JSON), or the starter design when none is given. */
export const loadDocument = (project: Project | null): Doc => docFromProject(project);

const norm = (name: string) => name.toLowerCase().replace(/[\s_]+/g, "_");
const lookup = (names: string[], wanted: string) => names.find((n) => norm(n) === norm(wanted));

/** Every data field the design reads, across all templates. Automatic fields (page number…) are not included. */
export const fieldsUsed = (doc: Doc): string[] => [...new Set(Object.values(doc.items).flatMap((items) => boundFields(items)))];

/** The source's records in the engine's own row form. Rows keep a stable id so edits and per-record changes stay attached to them. */
export function recordsFromSource(source: RecordSource, map: FieldMap = {}): RecordRow[] {
  const names = source.fields().map((f) => f.name);
  const out: RecordRow[] = [];
  for (let i = 0; i < source.count(); i++) {
    const values = source.record(i);
    const row: RecordRow = { [ID]: values[ID] ?? `ext-${i}-${uid()}` };
    for (const name of names) row[name] = values[name] ?? "";
    // Design fields that map to a differently named source field read from it.
    for (const [designField, sourceField] of Object.entries(map)) if (sourceField) row[designField] = values[sourceField] ?? "";
    out.push(row);
  }
  return out;
}

/** The best guess at which source field each design field should read (see FieldMap). */
export function suggestFieldMap(doc: Doc, source: RecordSource): FieldMap {
  const names = source.fields().map((f) => f.name);
  const wanted = fieldsUsed(doc);
  const exact: FieldMap = {};
  const rest: string[] = [];
  for (const field of wanted) { const hit = lookup(names, field); if (hit) exact[field] = hit; else rest.push(field); }
  const guessed = suggestMapping(rest, names);
  for (const field of rest) exact[field] = guessed[field]?.column ?? null;
  return exact;
}

export type ValidateOptions = {
  /** Check that text fits its box for every record (needs a browser, because text is measured). Off by default; large record sets can be slow. */
  text?: boolean;
  /** With `text`, stop after this many records (default: all). */
  textLimit?: number;
  /** How design fields read from the source. Fields mapped here are not reported missing. */
  map?: FieldMap;
};

/** Reports what a host would want to fix before printing: missing fields and, optionally, text that does not fit. */
export function validateDocument(doc: Doc, source: RecordSource, options: ValidateOptions = {}): ValidationReport {
  const issues: ValidationIssue[] = [];
  const used = fieldsUsed(doc);
  const names = source.fields().map((f) => f.name);
  const map = options.map ?? {};
  if (source.count() === 0) issues.push({ code: "no-records", severity: "warning", message: "There are no records to print." });
  for (const field of used) {
    const target = map[field];
    if (target === null) issues.push({ code: "unmapped-field", severity: "error", field, message: `“${fieldDisplayName(field)}” is not connected to any of your data.` });
    else if (!lookup(names, target ?? field)) issues.push({ code: "missing-field", severity: "error", field, message: `The design uses “${fieldDisplayName(field)}”, which your data does not have.` });
  }
  if (options.text && typeof document !== "undefined" && source.count() > 0) {
    const rows = recordsFromSource(source, map);
    const items: DesignItem[] = Object.values(doc.items).flat();
    const seen = new Set<string>();
    const last = Math.min(rows.length, options.textLimit ?? rows.length);
    for (let i = 0; i < last; i++) {
      const meta = { recordNumber: i + 1, pageNumber: 1, recordCount: rows.length, pageCount: 1 };
      for (const hit of instanceIssues(items, rows[i], meta, { w: doc.template.width * PX_PER_IN, h: doc.template.height * PX_PER_IN })) {
        if (seen.has(hit.item.id)) continue;
        seen.add(hit.item.id);
        issues.push({ code: hit.kind === "truncated" ? "text-truncated" : "text-overflow", severity: "warning", itemId: hit.item.id, recordIndex: i, message: hit.kind === "truncated" ? "Some text is cut off to fit its box." : "Some text does not fit its box." });
      }
    }
  }
  return { ok: !issues.some((i) => i.severity === "error"), issues, fieldsUsed: used };
}

export { CardShapeContext } from "../components/CardShape";
