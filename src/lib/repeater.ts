import type { DesignItem } from "../types";
import { radialCopies, type RadialSpec } from "./radial";
import { PX_PER_IN } from "./data";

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
export function linearCopies(spec: { count: number; gap?: number; place?: "even" | "gap" | "fill" }, W: number, H: number, cw: number, ch: number): { x: number; y: number; index: number }[] {
  if (cw <= 0 || W <= 0) return [];
  const gap = Math.max(0, spec.gap ?? 0);
  const place = spec.place ?? "even";
  let count = Math.max(1, Math.round(spec.count || 1));
  let step: number;
  if (place === "fill") { step = cw + gap; count = Math.max(1, Math.floor((W + gap) / step + 1e-9)); }
  else if (place === "gap") step = cw + gap;
  else step = count > 1 ? (W - cw) / (count - 1) : 0;
  count = Math.min(count, MAX_COPIES);
  const first = place === "even" && count === 1 ? (W - cw) / 2 : 0;
  return Array.from({ length: count }, (_, index) => ({ x: first + step * index, y: (H - ch) / 2, index }));
}

/** Where (page inches) the top-left of the first copy's own objects sits, so editing that copy in place lines up with the repeater. */
export function firstCopyOrigin(item: DesignItem): { x: number; y: number } {
  const spec = item.repeater;
  if (!spec) return { x: item.x, y: item.y };
  const size = sourceSize(spec.source), cw = size.w * PX_PER_IN, ch = size.h * PX_PER_IN;
  if (spec.mode === "linear") {
    const [spot] = linearCopies({ ...spec, gap: (spec.gap ?? 0) * PX_PER_IN }, item.w * PX_PER_IN, item.h * PX_PER_IN, cw, ch);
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
  return [{ id, type: "rect", x: 0, y: 0, w, h, fill: "#e9eee9", stroke: "none", ...(kind === "circle" ? { radius: 50, radiusUnit: "pct" as const } : null), name: kind === "circle" ? "Circle" : "Box", visible: true } as DesignItem];
}
