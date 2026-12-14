import type { DesignItem } from "../types";
import type { RadialSpec } from "./radial";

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
