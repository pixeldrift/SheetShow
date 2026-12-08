/**
 * Text on a circle. The circle is the largest one that fits the text box, centered in it.
 * `start` is where the text sits, in degrees clockwise from the top (0 = top, 90 = right, 180 = bottom).
 * `side`: "outside" puts the tops of the letters away from the center, reading clockwise (for the top of a badge);
 * "inside" puts the tops toward the center, reading counterclockwise (for the bottom, still left to right).
 * `anchor` is the edge of the text that touches the circle. Left unset it is the edge that keeps the text inside the box:
 * the top of outside text, the bottom of inside text.
 */
export type TextCurve = { start: number; side?: "outside" | "inside"; anchor?: "top" | "bottom"; /** The box the text had before it was curved, so converting back restores it. */ from?: { w: number; h: number } };

type Box = { x: number; y: number; w: number; h: number };
/** Straight text to curved: the box becomes a square as wide as it was, around the same center (the circle fits it). */
export function toCurved(item: Box): { curve: TextCurve } & Box {
  const s = item.w, cx = item.x + item.w / 2, cy = item.y + item.h / 2;
  return { curve: { start: 0, from: { w: item.w, h: item.h } }, x: Number((cx - s / 2).toFixed(4)), y: Number((cy - s / 2).toFixed(4)), w: s, h: s };
}
/** Curved text to straight: the box it had before comes back, around the same center. */
export function toStraight(item: Box, curve: TextCurve): Box {
  const w = curve.from?.w ?? item.w, h = curve.from?.h ?? Math.max(0.25, item.w / 4), cx = item.x + item.w / 2, cy = item.y + item.h / 2;
  return { x: Number((cx - w / 2).toFixed(4)), y: Number((cy - h / 2).toFixed(4)), w, h };
}

/** Cap height as a share of the font size, used to hang text from its top edge. */
export const CAP_HEIGHT = 0.72;

export const curveSide = (c: TextCurve) => c.side ?? "outside";
export const curveAnchor = (c: TextCurve) => c.anchor ?? (curveSide(c) === "outside" ? "top" : "bottom");

/** Where a point at `deg` (clockwise from the top) on a circle of radius `r` about (cx, cy) lies. */
export const onCircle = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
};

/** The radius the baseline runs along, given the box circle's radius and the font size (px). */
export function baselineRadius(c: TextCurve, boxRadius: number, fontPx: number): number {
  const cap = fontPx * CAP_HEIGHT, top = curveAnchor(c) === "top", outside = curveSide(c) === "outside";
  const r = outside ? (top ? boxRadius - cap : boxRadius) : top ? boxRadius + cap : boxRadius;
  return Math.max(1, r);
}

/**
 * The closed circular path the text runs along, with where on it the text starts and how it is anchored.
 * Left text starts at `start`, right text ends there, centered text is centered on it.
 */
export function curvePath(c: TextCurve, cx: number, cy: number, boxRadius: number, fontPx: number, align: "left" | "center" | "right" = "left") {
  const r = baselineRadius(c, boxRadius, fontPx), outside = curveSide(c) === "outside";
  const begin = align === "center" ? c.start + (outside ? -180 : 180) : c.start;
  const p0 = onCircle(cx, cy, r, begin), p1 = onCircle(cx, cy, r, begin + 180);
  const sweep = outside ? 1 : 0, f = (n: number) => Number(n.toFixed(3));
  const d = `M${f(p0.x)} ${f(p0.y)}A${f(r)} ${f(r)} 0 1 ${sweep} ${f(p1.x)} ${f(p1.y)}A${f(r)} ${f(r)} 0 1 ${sweep} ${f(p0.x)} ${f(p0.y)}Z`;
  return { d, radius: r, offset: align === "center" ? "50%" : align === "right" ? "100%" : "0%", anchor: (align === "center" ? "middle" : align === "right" ? "end" : "start") as "start" | "middle" | "end" };
}
