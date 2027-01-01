/**
 * A polystar is one shape for polygons and stars: `points` corners, and an inner size that pulls every second corner toward the center.
 * Inner size 100 (percent of the outer size) is a plain polygon, so a three pointed polystar at 100 is a triangle; less than 100 is a star.
 */
export type Poly = { points: number; inner: number; /** Corner rounding, 0 to 100 percent of the most the corners can take (half of the shorter side next to each). */ round?: number };

export const MIN_POINTS = 3;
export const MAX_POINTS = 24;

export const clampPoly = (p: Poly): Poly => ({ ...(p.round ? { round: Math.min(100, Math.max(0, p.round)) } : null), points: Math.min(MAX_POINTS, Math.max(MIN_POINTS, Math.round(p.points) || MIN_POINTS)), inner: Math.min(100, Math.max(5, p.inner || 100)) });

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

export function polystarPath(poly: Poly, x: number, y: number, w: number, h: number): string {
  const pts = polystarPoints(poly, x, y, w, h), k = Math.min(100, Math.max(0, poly.round ?? 0)) / 100;
  const f = (n: number) => n.toFixed(2);
  if (!k) return `${pts.map(([px, py], i) => `${i ? "L" : "M"}${f(px)} ${f(py)}`).join("")}Z`;
  // Each corner is cut back along both edges and joined with a curve that leans on the corner itself.
  const n = pts.length;
  let d = "";
  for (let i = 0; i < n; i++) {
    const [vx, vy] = pts[i], [px, py] = pts[(i + n - 1) % n], [nx, ny] = pts[(i + 1) % n];
    const d1 = Math.hypot(px - vx, py - vy), d2 = Math.hypot(nx - vx, ny - vy);
    const t = (k * Math.min(d1, d2)) / 2;
    const a = [vx + ((px - vx) / (d1 || 1)) * t, vy + ((py - vy) / (d1 || 1)) * t], b = [vx + ((nx - vx) / (d2 || 1)) * t, vy + ((ny - vy) / (d2 || 1)) * t];
    d += `${i ? "L" : "M"}${f(a[0])} ${f(a[1])}Q${f(vx)} ${f(vy)} ${f(b[0])} ${f(b[1])}`;
  }
  return `${d}Z`;
}

export const withShape = (from: Poly | undefined, to: Poly): Poly => (from?.round ? { ...to, round: from.round } : to);
export const TRIANGLE: Poly = { points: 3, inner: 100 };
export const STAR: Poly = { points: 5, inner: 45 };
export const describePoly = (p: Poly): string => (p.inner < 100 ? `${p.points} point star` : p.points === 3 ? "Triangle" : p.points === 4 ? "Diamond" : `${p.points} sided polygon`);
