import type { DesignItem } from "../types";

export type Radii = [number, number, number, number];

/** Corner radii in px for a w × h box, each limited to half the shorter side. */
export function cornerRadii(item: DesignItem, w: number, h: number): Radii {
  const max = Math.min(w, h) / 2;
  const toPx = (v: number) => Math.min(max, Math.max(0, item.radiusUnit === "px" ? v : item.radiusUnit === "in" ? v * 96 : (Math.min(w, h) * v) / 100));
  const r = item.radius ?? 0;
  const base = item.radii ?? [r, r, r, r];
  return base.map(toPx) as Radii;
}

export const isUniform = (radii: Radii) => radii.every((r) => r === radii[0]);

/** A rectangle with a different radius on each corner (top-left, top-right, bottom-right, bottom-left). */
export function roundedRectPath(x: number, y: number, w: number, h: number, [tl, tr, br, bl]: Radii): string {
  return `M${x + tl} ${y}H${x + w - tr}A${tr} ${tr} 0 0 1 ${x + w} ${y + tr}V${y + h - br}A${br} ${br} 0 0 1 ${x + w - br} ${y + h}H${x + bl}A${bl} ${bl} 0 0 1 ${x} ${y + h - bl}V${y + tl}A${tl} ${tl} 0 0 1 ${x + tl} ${y}Z`;
}

/** Converts a radius value between units so a shape keeps its look when the unit is switched. */
export type RadiusUnit = "pct" | "px" | "in";
export function convertRadius(value: number, from: RadiusUnit, to: RadiusUnit, sidePx: number): number {
  if (from === to) return value;
  const px = from === "pct" ? (value / 100) * sidePx : from === "in" ? value * 96 : value;
  if (to === "px") return Math.round(px * 10) / 10;
  if (to === "in") return Math.round((px / 96) * 1000) / 1000;
  return Math.min(50, Math.round((px / Math.max(1, sidePx)) * 1000) / 10);
}

/** Padding (inches) as top, right, bottom, left. */
export const paddingsOf = (item: DesignItem): [number, number, number, number] => {
  const p = Math.max(0, item.padding ?? 0);
  return item.paddings ?? [p, p, p, p];
};
