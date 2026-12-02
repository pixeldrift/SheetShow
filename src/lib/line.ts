import type { DesignItem } from "../types";

export type Pt = { x: number; y: number };
type Box = Pick<DesignItem, "x" | "y" | "w" | "h" | "rotation" | "lineFlipX" | "lineFlipY">;

/** Where a line starts and ends, in inches on the template (turns of the whole line included). */
export function linePoints(item: Box): { a: Pt; b: Pt } {
  const local = { a: { x: item.lineFlipX ? item.w : 0, y: item.lineFlipY ? item.h : 0 }, b: { x: item.lineFlipX ? 0 : item.w, y: item.lineFlipY ? 0 : item.h } };
  const th = ((item.rotation ?? 0) * Math.PI) / 180, cos = Math.cos(th), sin = Math.sin(th), cx = item.w / 2, cy = item.h / 2;
  const world = (p: Pt): Pt => ({ x: item.x + cx + (p.x - cx) * cos - (p.y - cy) * sin, y: item.y + cy + (p.x - cx) * sin + (p.y - cy) * cos });
  return { a: world(local.a), b: world(local.b) };
}

const round = (n: number) => Math.round(n * 1000) / 1000;
/** The box and flips that put a line's two ends exactly at `a` and `b` (the turn is folded into the points). */
export function lineFromPoints(a: Pt, b: Pt): Pick<DesignItem, "x" | "y" | "w" | "h" | "rotation" | "lineFlipX" | "lineFlipY"> {
  return {
    x: round(Math.min(a.x, b.x)), y: round(Math.min(a.y, b.y)), w: round(Math.abs(a.x - b.x)), h: round(Math.abs(a.y - b.y)),
    rotation: undefined, lineFlipX: a.x > b.x ? true : undefined, lineFlipY: a.y > b.y ? true : undefined,
  };
}
