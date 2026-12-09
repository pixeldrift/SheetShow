import type { DesignItem, InstanceOverride, PageMeta, Plan, Project, RecordRow, Sheet, Variant, VariantRule } from "../types";
import { defaultPlan } from "./packet";
import { starterItems, starterRecords } from "./data";
import { withIds } from "./records";
import { applyMapping } from "./mapping";

/** Everything the undo history covers: the whole design, its data and its print setup. No view or selection state lives here. */
export type Doc = {
  items: Record<string, DesignItem[]>; variants: Variant[]; rules: VariantRule[]; template: Project["template"]; sheets: Record<string, Sheet>; pages: PageMeta[]; plan: Plan;
  records: RecordRow[]; fileName: string; overrides: Record<string, InstanceOverride>; copies?: number;
};

export const DEFAULT_NAME = "Untitled project";
export const defaultSheet: Sheet = { pageWidth: 8.5, pageHeight: 11, columns: 2, rows: 4, gapX: 0.18, gapY: 0.18, marginX: 0.25, marginY: 0.25, repeatMode: "next", cropMarks: false };

/** The document a saved project describes; with no project, the starter design and sample people. */
/** Older files could keep an override paused ("off"). That state is gone: a paused override showed the original, so it is dropped. */
export function withoutPaused(overrides: Record<string, InstanceOverride>): Record<string, InstanceOverride> {
  return Object.fromEntries(Object.entries(overrides).filter(([, o]) => !o.off));
}

export function docFromProject(project: Project | null): Doc {
  const vs = project?.variants?.length ? project.variants : [{ id: "a", name: "Template A", items: project?.items ?? starterItems }];
  const pgs = project?.pages?.length ? project.pages : [{ id: "p1", name: "Page 1", sheet: project?.sheet ?? defaultSheet }];
  return {
    items: Object.fromEntries(vs.map((v) => [v.id, v.items])), variants: vs.map(({ id, name }) => ({ id, name })), rules: project?.rules ?? [],
    template: project?.template ?? { width: 3.5, height: 2 },
    sheets: Object.fromEntries(pgs.map((p) => [p.id, p.sheet])), pages: pgs.map(({ id, name }) => ({ id, name })), plan: project?.plan ?? defaultPlan(pgs[0].id),
    records: withIds(project?.records ?? starterRecords), fileName: project?.fileName ?? "people.csv", overrides: withoutPaused(project?.overrides ?? {}), copies: project?.copies,
  };
}

/** The saved form of a document (the older single-template fields stay filled in so earlier versions can still open the file). */
export function projectFromDoc(d: Doc, extras: Pick<Project, "name" | "fonts">): Project {
  return {
    version: 1, name: extras.name, fileName: d.fileName, records: d.records, items: d.items[d.variants[0].id] ?? [], template: d.template, sheet: d.sheets[d.pages[0].id],
    pages: d.pages.map((p) => ({ ...p, sheet: d.sheets[p.id] })), plan: d.plan, fonts: extras.fonts,
    variants: d.variants.map((v) => ({ ...v, items: d.items[v.id] ?? [] })), rules: d.rules, overrides: d.overrides, ...(d.copies ? { copies: d.copies } : {}),
  };
}

/** Applies a column mapping to the linked text and rules of every template. */
export const mapAllTemplates = (map: Record<string, DesignItem[]>, mapping: Record<string, string | null>) =>
  Object.fromEntries(Object.entries(map).map(([id, list]) => [id, applyMapping(list, mapping)]));
