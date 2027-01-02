import type { DesignItem } from "../types";
import { radialCopies, type RadialSpec } from "./radial";
import { PX_PER_IN } from "./data";
import { aabb, type Box } from "./align";
import { DESIGN } from "./designColors";
import { pathOf, withPath, type GroupRef } from "./groups";

/**
 * A repeater copies something evenly: around a circle (radial) or along a line (linear).
 * What it copies is either a built-in shape (wedges or circles in a ring, boxes or circles in a row) or your own objects.
 * Lengths are inches unless a function says pixels.
 */
export type RepeaterSpec = Omit<RadialSpec, "shape"> & {
  mode?: "radial" | "linear";
  /** Wedges (boxes in a row), circles, or your own objects. */
  shape?: "wedge" | "circle" | "objects";
  /** Your own objects, positioned from the top-left corner of their combined box. */
  source?: DesignItem[];
  /** Linear: spread `count` copies evenly across the full length, space `count` copies a fixed gap apart, or fill the length with as many as fit. */
  place?: "even" | "gap" | "fill";
  /** Linear, your own objects: how many rows (the copies go across `count` columns and down this many rows, a grid). 1 is a single line. */
  rows?: number;
  /** Space between rows (inches); the column spacing is used when unset. */
  rowGap?: number;
  /** Radial copies of your objects turn to face outward (on unless set to false). */
  turn?: boolean;
};

export const MAX_COPIES = 500;

/** The size of the combined box of some objects, from their top-left corner (inches). */
export function sourceSize(source: DesignItem[] | undefined): { w: number; h: number } {
  let w = 0, h = 0;
  for (const i of source ?? []) { w = Math.max(w, i.x + i.w); h = Math.max(h, i.y + i.h); }
  return { w, h };
}

/**
 * Copies along a line inside a box of W by H (px). Each copy is cw by ch. Positions are top-left corners.
 * A built-in shape is as tall as the box (cw = ch = H); your own objects keep their own size and sit in the middle of the box's height.
 */
export function linearCopies(spec: { count: number; gap?: number; place?: "even" | "gap" | "fill"; rows?: number; rowGap?: number }, W: number, H: number, cw: number, ch: number): { x: number; y: number; index: number }[] {
  if (cw <= 0 || W <= 0) return [];
  const place = spec.place ?? "even";
  /** Positions along one axis: `want` copies of `size` in `room`, spread evenly, a fixed gap apart, or as many as fit. */
  const along = (want: number, room: number, size: number, gapIn: number, fillIt = place === "fill") => {
    const gap = Math.max(0, gapIn);
    let n = Math.max(1, Math.round(want || 1)), step: number;
    if (fillIt) { step = size + gap; n = Math.max(1, Math.floor((room + gap) / step + 1e-9)); }
    else if (place === "gap") step = size + gap;
    else step = n > 1 ? (room - size) / (n - 1) : 0;
    const first = place === "even" && n === 1 ? (room - size) / 2 : 0;
    return { n, step, first };
  };
  const cols = along(spec.count, W, cw, spec.gap ?? 0);
  // One row (the default) sits in the middle of the box's height, as it always has; more rows spread down the height the same way.
  const rowsWanted = spec.rows ?? 1;
  const down = rowsWanted <= 1 ? { n: 1, step: 0, first: (H - ch) / 2 } : along(rowsWanted, H, ch, spec.rowGap ?? spec.gap ?? 0, false);
  const nCols = Math.min(cols.n, MAX_COPIES), nRows = Math.max(1, Math.min(down.n, Math.floor(MAX_COPIES / nCols)));
  const spots: { x: number; y: number; index: number }[] = [];
  for (let r = 0; r < nRows; r++) for (let c = 0; c < nCols; c++) spots.push({ x: cols.first + cols.step * c, y: down.first + down.step * r, index: r * nCols + c });
  return spots;
}

/** Where (page inches) the top-left of the first copy's own objects sits, so editing that copy in place lines up with the repeater. */
export function firstCopyOrigin(item: DesignItem): { x: number; y: number } {
  const spec = item.repeater;
  if (!spec) return { x: item.x, y: item.y };
  const size = sourceSize(spec.source), cw = size.w * PX_PER_IN, ch = size.h * PX_PER_IN;
  if (spec.mode === "linear") {
    const [spot] = linearCopies({ ...spec, gap: (spec.gap ?? 0) * PX_PER_IN, rowGap: spec.rowGap === undefined ? undefined : spec.rowGap * PX_PER_IN }, item.w * PX_PER_IN, item.h * PX_PER_IN, cw, ch);
    return { x: item.x + (spot?.x ?? 0) / PX_PER_IN, y: item.y + (spot?.y ?? 0) / PX_PER_IN };
  }
  const [copy] = radialCopies({ ...spec, inner: (spec.inner ?? 0) * PX_PER_IN }, Math.min(item.w, item.h) * PX_PER_IN / 2);
  return { x: item.x + item.w / 2 + (copy?.x ?? 0) / PX_PER_IN - size.w / 2, y: item.y + item.h / 2 + (copy?.y ?? 0) / PX_PER_IN - size.h / 2 };
}

/** A copy's objects scaled to a new overall size (each object's position and size scale with it; text grows with the smaller side). */
export function resizeSource(source: DesignItem[], width: number, height: number): DesignItem[] {
  const size = sourceSize(source);
  if (size.w <= 0 || size.h <= 0) return source;
  const sx = width / size.w, sy = height / size.h, k = Math.min(sx, sy);
  const r = (n: number) => Math.round(n * 10000) / 10000;
  return source.map((i) => ({ ...i, x: r(i.x * sx), y: r(i.y * sy), w: r(i.w * sx), h: r(i.h * sy), ...(i.fontSize ? { fontSize: r(i.fontSize * k) } : null) }));
}

/** A one-object source for the box and circle shortcuts. */
export function shapeSource(kind: "box" | "circle", w: number, h: number, id: string): DesignItem[] {
  return [{ id, type: "rect", x: 0, y: 0, w, h, fill: DESIGN.fill, stroke: "none", ...(kind === "circle" ? { radius: 50, radiusUnit: "pct" as const } : null), name: kind === "circle" ? "Circle" : "Box", visible: true } as DesignItem];
}

/**
 * Where each copy of a repeater sits on the page (inches, as axis-aligned boxes), so other objects can snap to the copies and not only
 * to the repeater's overall box. Built-in wedges aren't boxes, so they give none.
 */
export function copyBoxes(item: DesignItem): Box[] {
  const spec = item.repeater;
  if (item.type !== "repeater" || !spec) return [];
  const objects = spec.shape === "objects";
  const size = sourceSize(spec.source);
  const cx = item.x + item.w / 2, cy = item.y + item.h / 2;
  // A copy's own box, then turned with the repeater about its center.
  const place = (x: number, y: number, w: number, h: number, extra = 0): Box => {
    const r = ((item.rotation ?? 0) * Math.PI) / 180, mx = x + w / 2 - cx, my = y + h / 2 - cy;
    const rx = cx + mx * Math.cos(r) - my * Math.sin(r), ry = cy + mx * Math.sin(r) + my * Math.cos(r);
    return aabb({ x: rx - w / 2, y: ry - h / 2, w, h, rotation: (item.rotation ?? 0) + extra } as DesignItem);
  };
  if (spec.mode === "linear") {
    const strokePx = item.stroke && item.stroke !== "none" ? (item.strokeWidth ?? 1) * 96 / 72 : 0;
    const cw = objects ? size.w * PX_PER_IN : Math.max(0, item.h * PX_PER_IN - strokePx), ch = objects ? size.h * PX_PER_IN : cw;
    const spots = linearCopies({ ...spec, gap: (spec.gap ?? 0) * PX_PER_IN, rowGap: spec.rowGap === undefined ? undefined : spec.rowGap * PX_PER_IN, rows: objects ? spec.rows : 1 }, objects ? item.w * PX_PER_IN : item.w * PX_PER_IN - strokePx, item.h * PX_PER_IN, cw, ch);
    return spots.map((s) => place(item.x + s.x / PX_PER_IN + (objects ? 0 : strokePx / 2 / PX_PER_IN), item.y + s.y / PX_PER_IN, cw / PX_PER_IN, ch / PX_PER_IN));
  }
  if (!objects) return [];
  const R = Math.max(0, Math.min(item.w, item.h) * PX_PER_IN / 2);
  return radialCopies({ ...spec, inner: (spec.inner ?? 0) * PX_PER_IN }, R).map((c) =>
    place(cx + c.x / PX_PER_IN - size.w / 2, cy + c.y / PX_PER_IN - size.h / 2, size.w, size.h, spec.turn === false ? 0 : c.angle));
}

/** A repeater from objects on the page: they are measured from their own top-left corner, and the repeater is placed so its first copy sits exactly where they are. */
export function packRepeater(base: DesignItem, kids: DesignItem[]): DesignItem {
  const minX = Math.min(...kids.map((k) => k.x)), minY = Math.min(...kids.map((k) => k.y));
  const source = kids.map((c) => ({ ...c, x: r4(c.x - minX), y: r4(c.y - minY), groupId: undefined, groupName: undefined, inner: undefined, locked: undefined }));
  const spec = { ...base.repeater!, source };
  const o = firstCopyOrigin({ ...base, x: 0, y: 0, repeater: spec });
  return { ...base, x: r4(minX - o.x), y: r4(minY - o.y), repeater: spec };
}

const r4 = (n: number) => Math.round(n * 10000) / 10000;

/** What a repeater repeats, as ordinary objects at their page positions (the first copy). */
export function sourceOnPage(item: DesignItem): DesignItem[] {
  const o = firstCopyOrigin(item);
  return (item.repeater?.source ?? []).map((s) => ({ ...s, x: r4(s.x + o.x), y: r4(s.y + o.y) }));
}

/** Drag objects into a repeater: they join what it repeats, at the place they are now measured against its first copy. */
export function addToRepeater(list: DesignItem[], repeaterId: string, ids: string[]): DesignItem[] {
  const rep = list.find((i) => i.id === repeaterId);
  if (!rep || rep.type !== "repeater" || !rep.repeater) return list;
  const taken = list.filter((i) => ids.includes(i.id) && i.id !== repeaterId && i.type !== "repeater");
  if (!taken.length) return list;
  const kids = [...sourceOnPage(rep), ...taken];
  const packed = packRepeater({ ...rep, repeater: { ...rep.repeater, shape: "objects" } }, kids);
  const gone = new Set(taken.map((t) => t.id));
  return list.filter((i) => !gone.has(i.id)).map((i) => (i.id === repeaterId ? packed : i));
}

/**
 * Drag one repeated object out of a repeater: it becomes an ordinary object where its first copy is, just above or below `targetId`
 * in the stacking order. A repeater must keep at least one object, so the last one stays.
 */
export function takeOutOfRepeater(list: DesignItem[], repeaterId: string, childId: string, targetId: string | null, above: boolean, newId: string): DesignItem[] {
  const rep = list.find((i) => i.id === repeaterId);
  const source = rep?.repeater?.source;
  if (!rep || !source || source.length < 2) return list;
  const page = sourceOnPage(rep);
  const out = page.find((s) => s.id === childId);
  if (!out) return list;
  const packed = packRepeater(rep, page.filter((s) => s.id !== childId));
  const moved: DesignItem = { ...out, id: newId };
  const next = list.map((i) => (i.id === repeaterId ? packed : i));
  const at = targetId ? next.findIndex((i) => i.id === targetId) : -1;
  const index = at < 0 ? next.findIndex((i) => i.id === repeaterId) + 1 : at + (above ? 1 : 0);
  return [...next.slice(0, index), moved, ...next.slice(index)];
}


/** Turns what a repeater repeats into ordinary objects at a spot on the page: the copy's center, and how far it is turned (degrees), then turned again with the repeater. */
function placeCopy(rep: DesignItem, source: DesignItem[], center: { x: number; y: number }, angle: number, newId: () => string): DesignItem[] {
  const size = sourceSize(source);
  const rc = { x: rep.x + rep.w / 2, y: rep.y + rep.h / 2 };
  const turn = (p: { x: number; y: number }, about: { x: number; y: number }, deg: number) => {
    const r = (deg * Math.PI) / 180, dx = p.x - about.x, dy = p.y - about.y;
    return { x: about.x + dx * Math.cos(r) - dy * Math.sin(r), y: about.y + dx * Math.sin(r) + dy * Math.cos(r) };
  };
  const own = rep.rotation ?? 0;
  return source.map((s) => {
    // The object's center inside the copy, turned about the copy's center, then the whole thing turned about the repeater's center.
    const local = { x: center.x + (s.x + s.w / 2 - size.w / 2), y: center.y + (s.y + s.h / 2 - size.h / 2) };
    const c = turn(turn(local, center, angle), rc, own);
    const rotation = (s.rotation ?? 0) + angle + own;
    return { ...s, id: newId(), x: r4(c.x - s.w / 2), y: r4(c.y - s.h / 2), ...(rotation % 360 ? { rotation: r4(rotation) } : { rotation: undefined }), groupId: undefined, groupName: undefined, inner: undefined };
  });
}

/** Every copy of a repeater of your own objects as ordinary objects, one list per copy (page inches). */
export function copiesAsItems(rep: DesignItem, newId: () => string): DesignItem[][] {
  const spec = rep.repeater;
  if (rep.type !== "repeater" || !spec || spec.shape !== "objects" || !spec.source?.length) return [];
  const size = sourceSize(spec.source);
  if (spec.mode === "linear") {
    const spots = linearCopies({ ...spec, gap: (spec.gap ?? 0) * PX_PER_IN, rowGap: spec.rowGap === undefined ? undefined : spec.rowGap * PX_PER_IN }, rep.w * PX_PER_IN, rep.h * PX_PER_IN, size.w * PX_PER_IN, size.h * PX_PER_IN);
    return spots.map((s) => placeCopy(rep, spec.source!, { x: rep.x + s.x / PX_PER_IN + size.w / 2, y: rep.y + s.y / PX_PER_IN + size.h / 2 }, 0, newId));
  }
  const R = Math.max(0, Math.min(rep.w, rep.h) * PX_PER_IN / 2);
  return radialCopies({ ...spec, inner: (spec.inner ?? 0) * PX_PER_IN }, R).map((c) =>
    placeCopy(rep, spec.source!, { x: rep.x + rep.w / 2 + c.x / PX_PER_IN, y: rep.y + rep.h / 2 + c.y / PX_PER_IN }, spec.turn === false ? 0 : c.angle, newId));
}

const groupUp = (items: DesignItem[], name: string, newId: () => string): DesignItem[] => {
  if (items.length < 2) return items;
  const ref: GroupRef = { id: newId(), name };
  return items.map((i) => withPath(i, [ref, ...pathOf(i)]));
};

/**
 * Stop being a repeater and go back to the original shapes, where the first copy is: one plain object, or a group when there are several.
 * Returns the new list and the ids that replaced the repeater.
 */
export function releaseRepeater(list: DesignItem[], repeaterId: string, groupName: string, newId: () => string): { list: DesignItem[]; ids: string[] } {
  const rep = list.find((i) => i.id === repeaterId);
  const spec = rep?.repeater;
  if (!rep || !spec?.source?.length) return { list, ids: [repeaterId] };
  const o = firstCopyOrigin(rep), size = sourceSize(spec.source);
  const made = groupUp(placeCopy(rep, spec.source, { x: o.x + size.w / 2, y: o.y + size.h / 2 }, 0, newId), groupName, newId);
  return { list: replaceWith(list, repeaterId, made), ids: made.map((m) => m.id) };
}

/**
 * Make every copy real. One shape repeated becomes that many shapes in one group; several shapes repeated become one group per copy,
 * so each repeat moves as a unit, and a group around all the copies keeps the whole pattern together.
 */
export function copiesToLayers(list: DesignItem[], repeaterId: string, groupName: (n: number) => string, newId: () => string): { list: DesignItem[]; ids: string[] } {
  const rep = list.find((i) => i.id === repeaterId);
  const copies = rep ? copiesAsItems(rep, newId) : [];
  if (!rep || !copies.length) return { list, ids: [repeaterId] };
  let made: DesignItem[];
  if (copies[0].length > 1) {
    const each = copies.flatMap((c, n) => groupUp(c, groupName(n + 1), newId));
    // A group of groups: every copy is its own group, and one group holds them all.
    const outer: GroupRef | null = copies.length > 1 ? { id: newId(), name: groupName(0) } : null;
    made = outer ? each.map((i) => withPath(i, [outer, ...pathOf(i)])) : each;
  } else made = groupUp(copies.flat(), groupName(0), newId);
  return { list: replaceWith(list, repeaterId, made), ids: made.map((m) => m.id) };
}

const replaceWith = (list: DesignItem[], id: string, items: DesignItem[]): DesignItem[] => {
  const at = list.findIndex((i) => i.id === id);
  return [...list.slice(0, at), ...items, ...list.slice(at + 1)];
};
