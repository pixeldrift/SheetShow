import type { DesignItem, RecordMeta, RecordRow, Template } from "../types";
import { valueOf } from "./conditions";
import { tokenFields } from "./merge";

/**
 * Stacking and growing. A group set to stack keeps its objects in rows (objects side by side, overlapping in height, are one row);
 * each record shows only the rows that have something to show, closed up with the designed spacing. The template itself can grow or
 * shrink to fit, keeping one edge (the anchor) fixed.
 */

type Axis = { pos: "y" | "x"; size: "h" | "w" };
const AXES: Record<"down" | "right", Axis> = { down: { pos: "y", size: "h" }, right: { pos: "x", size: "w" } };
const EPS = 1e-6;
const round = (n: number) => Math.round(n * 10000) / 10000;

export type FlowContext = {
  record: RecordRow;
  meta: RecordMeta;
  /** How big the object really is for this record (a text box grows to fit its words): width and height in inches. */
  extent: (item: DesignItem) => { w: number; h: number };
};

/** Whether an object is tied to data. */
export const isDataLinked = (item: DesignItem): boolean =>
  (item.type === "text" && (!!item.field || /\{\{/.test(item.text ?? ""))) || (item.type === "image" && !!item.imageSource);

/** Whether a data-linked object has nothing to show for this record (every field it uses is blank). */
export function isBlank(item: DesignItem, record: RecordRow, meta: RecordMeta): boolean {
  const fields = item.type === "text" ? [...(item.field ? [item.field] : []), ...tokenFields(item.text ?? "")]
    : item.imageSource?.mode === "column" ? [item.imageSource.column] : [];
  if (item.type === "image" && item.imageSource?.mode === "pattern") return false;
  return fields.length > 0 && fields.every((f) => valueOf(f, record, meta).trim() === "");
}

/** The rows of a stack: members sorted along the axis, merged while they overlap (by their designed size). */
export function stackRows(members: DesignItem[], dir: "down" | "right"): DesignItem[][] {
  const { pos, size } = AXES[dir];
  const sorted = [...members].sort((a, b) => a[pos] - b[pos]);
  const rows: DesignItem[][] = [];
  let end = -Infinity;
  for (const item of sorted) {
    if (rows.length && item[pos] < end - EPS) { rows[rows.length - 1].push(item); end = Math.max(end, item[pos] + item[size]); }
    else { rows.push([item]); end = item[pos] + item[size]; }
  }
  return rows;
}

/** Lays out every stacking group for one record. Returns the moved objects (rows with nothing to show become hidden). */
export function flowStacks(items: DesignItem[], ctx: FlowContext): DesignItem[] {
  const groups = new Map<string, DesignItem[]>();
  for (const item of items) if (item.stack && item.groupId) groups.set(item.groupId, [...(groups.get(item.groupId) ?? []), item]);
  if (!groups.size) return items;
  const out = new Map<string, DesignItem>();
  for (const members of groups.values()) {
    const { dir, gap } = members[0].stack!;
    const { pos, size } = AXES[dir];
    const rows = stackRows(members, dir);
    const start = rows[0][0][pos];
    let cursor = start, previousEnd = start, showing = 0;
    rows.forEach((row, k) => {
      const rowStart = Math.min(...row.map((m) => m[pos]));
      const rowDesignedEnd = Math.max(...row.map((m) => m[pos] + m[size]));
      const linked = row.filter((m) => m.visible !== false && isDataLinked(m));
      const visible = row.filter((m) => m.visible !== false);
      const gone = !visible.length || (linked.length > 0 && linked.every((m) => isBlank(m, ctx.record, ctx.meta)));
      if (gone) { for (const m of row) out.set(m.id, { ...m, visible: false }); previousEnd = rowDesignedEnd; return; }
      const designedGap = k === 0 || !showing ? 0 : Math.max(0, rowStart - previousEnd);
      const at = cursor + (showing ? (gap ?? designedGap) : 0);
      const reach = Math.max(...row.map((m) => (m[pos] - rowStart) + Math.max(m[size], ctx.extent(m)[size])));
      for (const m of row) out.set(m.id, { ...m, [pos]: round(at + (m[pos] - rowStart)) });
      cursor = at + reach;
      previousEnd = rowDesignedEnd;
      showing++;
    });
  }
  return items.map((i) => out.get(i.id) ?? i);
}

/** The template's size for one record, and the objects moved to suit it. Fixed templates pass through unchanged. */
export function fitTemplate(items: DesignItem[], template: Pick<Template, "width" | "height" | "grow">, ctx: FlowContext, designed: DesignItem[] = items): { items: DesignItem[]; width: number; height: number } {
  const grow = template.grow;
  const flowed = flowStacks(items, ctx);
  if (!grow) return { items: flowed, width: template.width, height: template.height };
  const vertical = grow.axis === "height";
  const pos = vertical ? "y" : "x", size = vertical ? "h" : "w";
  const total = vertical ? template.height : template.width;
  const live = (list: DesignItem[], real: boolean) => list.filter((i) => i.visible !== false && !i.reference).map((i) => i[pos] + (real ? Math.max(i[size], ctx.extent(i)[size]) : i[size]));
  const designedEnd = Math.max(0, ...live(designed, false));
  const pad = Math.max(0, total - designedEnd); // the margin left past the last object stays
  const end = Math.max(0, ...live(flowed, true));
  const next = Math.max(grow.min ?? 0, round(end + pad));
  const shift = (next - total) * (grow.anchor === "end" ? 1 : grow.anchor === "center" ? 0.5 : 0);
  const moved = shift ? flowed.map((i) => ({ ...i, [pos]: round(i[pos] + shift) })) : flowed;
  return { items: moved, width: vertical ? template.width : next, height: vertical ? next : template.height };
}
