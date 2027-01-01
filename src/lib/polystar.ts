/**
 * A polystar is one shape for polygons and stars: `points` corners, and an inner size that pulls every second corner toward the center.
 * Inner size 100 (percent of the outer size) is a plain polygon, so a three pointed polystar at 100 is a triangle; less than 100 is a star.
 */
export type Poly = { points: number; inner: number };

export const MIN_POINTS = 3;
export const MAX_POINTS = 24;

export const clampPoly = (p: Poly): Poly => ({ points: Math.min(MAX_POINTS, Math.max(MIN_POINTS, Math.round(p.points) || MIN_POINTS)), inner: Math.min(100, Math.max(5, p.inner || 100)) });

/** The corners of a polystar that fills a box of w by h at (x, y): the first corner points up, and the whole shape is stretched to touch all four sides. */
export function polystarPoints(poly: Poly, x: number, y: number, w: number, h: number): [number, number][] {
  const { points, inner } = clampPoly(poly);
  const star = inner < 100, n = star ? points * 2 : points;
  const unit: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const r = star && i % 2 === 1 ? inner / 100 : 1, a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    unit.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  const xs = unit.map((p) => p[0]), ys = unit.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return unit.map(([px, py]) => [x + ((px - x0) / (x1 - x0 || 1)) * w, y + ((py - y0) / (y1 - y0 || 1)) * h]);
}

export const polystarPath = (poly: Poly, x: number, y: number, w: number, h: number): string =>
  `${polystarPoints(poly, x, y, w, h).map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(2)} ${py.toFixed(2)}`).join("")}Z`;

export const TRIANGLE: Poly = { points: 3, inner: 100 };
export const STAR: Poly = { points: 5, inner: 45 };
export const describePoly = (p: Poly): string => (p.inner < 100 ? `${p.points} point star` : p.points === 3 ? "Triangle" : p.points === 4 ? "Diamond" : `${p.points} sided polygon`);
