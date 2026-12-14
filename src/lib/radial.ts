/**
 * Radial patterns: wedges, pie slices, rings of segments and rings of circles, repeated evenly around a center.
 * Pure geometry. Lengths share one unit (the caller passes pixels); angles are degrees clockwise from the top.
 * Each segment's radial edges are parallel to the true radial line and `gap` apart, so the space between segments has an even width.
 */
export type RadialSpec = {
  /** How many segments. */
  count: number;
  /** Distance from the center to the inner edge of each segment (0 makes pie slices). */
  inner: number;
  /** Where the first segment starts (degrees clockwise from the top). Default 0. */
  start?: number;
  /** How far around the pattern goes (degrees). Default 360. */
  sweep?: number;
  /** Even space between neighboring segments. */
  gap?: number;
  /** Rounds each segment's corners. */
  corner?: number;
  /** A wedge (ring segment), or a circle centered in each segment's space. */
  shape?: "wedge" | "circle";
  /** Every other segment's fill (the main fill is used when unset). */
  fill2?: string;
};

export type RadialPath = { d: string; /** Which segment this is, 0-based (for alternating fills). */ index: number; evenodd?: boolean };

const rad = (deg: number) => (deg * Math.PI) / 180;
const f = (n: number) => Number(n.toFixed(2));
const pt = (x: number, y: number) => `${f(x)} ${f(y)}`;
type V = [number, number];
/** Unit vector pointing out from the center at `deg` (clockwise from the top; screen coordinates, y down). */
const out = (deg: number): V => [Math.sin(rad(deg)), -Math.cos(rad(deg))];
/** Unit vector along the clockwise direction at `deg`. */
const tan = (deg: number): V => [Math.cos(rad(deg)), Math.sin(rad(deg))];

const circlePath = (cx: number, cy: number, r: number) => `M${pt(cx - r, cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;

/** The outline of every segment, centered on the origin. R is the outer radius. */
export function radialPaths(spec: RadialSpec, R: number): RadialPath[] {
  const count = Math.max(1, Math.min(360, Math.round(spec.count || 1)));
  const sweep = Math.max(1, Math.min(360, spec.sweep ?? 360));
  const start = spec.start ?? 0;
  const r = Math.max(0, Math.min(spec.inner, R - 0.01));
  const delta = sweep / count;
  const g2 = Math.max(0, spec.gap ?? 0) / 2;
  if (R <= 0) return [];

  if (spec.shape === "circle") {
    const rm = (R + r) / 2;
    const dia = Math.min(R - r, count === 1 ? R - r : 2 * rm * Math.sin(rad(delta) / 2) - g2 * 2);
    if (dia <= 0.5) return [];
    return Array.from({ length: count }, (_, i) => {
      const a = start + delta * (i + 0.5);
      const [ux, uy] = out(a);
      return { d: circlePath(ux * rm, uy * rm, dia / 2), index: i };
    });
  }

  // One whole disc or ring.
  if (count === 1 && sweep >= 359.99) {
    return [{ d: r > 0 ? `${circlePath(0, 0, R)}${circlePath(0, 0, r)}` : circlePath(0, 0, R), index: 0, evenodd: true }];
  }

  const half = rad(delta) / 2;
  const room = (r > 0 ? r : R / 3) * Math.sin(half) - g2; // half the width at the inner edge (or a third of the way out, for pie slices)
  let rc = Math.max(0, spec.corner ?? 0);
  rc = Math.min(rc, (R - r) / 2.05, Math.max(0, room) / 1.05);
  if (rc < 0.3) rc = 0;
  if (g2 >= R * Math.sin(half) * 0.98) return [];

  const paths: RadialPath[] = [];
  for (let i = 0; i < count; i++) {
    const a1 = start + delta * i, a2 = a1 + delta;
    const u1 = out(a1), u2 = out(a2);
    const n1 = tan(a1), n2: V = [-tan(a2)[0], -tan(a2)[1]]; // into the segment from each edge
    /** A point at distance s along an edge, shifted `o` into the segment. */
    const on = (u: V, n: V, s: number, o: number): V => [u[0] * s + n[0] * o, u[1] * s + n[1] * o];
    /** The fillet at an edge/arc corner: returns the tangent point on the edge, the arc tangent point, and the fillet center. */
    const corner = (u: V, n: V, radius: number, isOuter: boolean) => {
      const dc = isOuter ? radius - rc : radius + rc, off = g2 + rc;
      const s = Math.sqrt(Math.max(0, dc * dc - off * off));
      const c = on(u, n, s, off);
      const len = Math.hypot(c[0], c[1]) || 1;
      return { edge: on(u, n, s, g2), arc: [(c[0] / len) * radius, (c[1] / len) * radius] as V };
    };
    // Where an edge meets a circle with no rounding: s along the edge, g2 sideways.
    const meet = (u: V, n: V, radius: number) => on(u, n, Math.sqrt(Math.max(0, radius * radius - g2 * g2)), g2);

    const large = delta > 180 ? 1 : 0;
    const arc = (radius: number, sweepFlag: 0 | 1, to: V) => `A${f(radius)} ${f(radius)} 0 ${large} ${sweepFlag} ${pt(to[0], to[1])}`;
    const fillet = (to: V) => `A${f(rc)} ${f(rc)} 0 0 1 ${pt(to[0], to[1])}`;
    let d = "";
    if (rc > 0) {
      const o1 = corner(u1, n1, R, true), o2 = corner(u2, n2, R, true);
      d += `M${r > 0 ? "" : ""}`;
      if (r > 0) {
        const i1 = corner(u1, n1, r, false), i2 = corner(u2, n2, r, false);
        d = `M${pt(...i1.edge)}L${pt(...o1.edge)}${fillet(o1.arc)}${arc(R, 1, o2.arc)}${fillet(o2.edge)}L${pt(...i2.edge)}${fillet(i2.arc)}${arc(r, 0, i1.arc)}${fillet(i1.edge)}Z`;
      } else {
        const apex = g2 > 0 ? ([out(a1 + delta / 2)[0] * (g2 / Math.sin(half)), out(a1 + delta / 2)[1] * (g2 / Math.sin(half))] as V) : ([0, 0] as V);
        d = `M${pt(...apex)}L${pt(...o1.edge)}${fillet(o1.arc)}${arc(R, 1, o2.arc)}${fillet(o2.edge)}Z`;
      }
    } else if (r > 0) {
      d = `M${pt(...meet(u1, n1, r))}L${pt(...meet(u1, n1, R))}${arc(R, 1, meet(u2, n2, R))}L${pt(...meet(u2, n2, r))}${arc(r, 0, meet(u1, n1, r))}Z`;
    } else {
      const m = out(a1 + delta / 2), k = g2 > 0 ? g2 / Math.sin(half) : 0;
      d = `M${pt(m[0] * k, m[1] * k)}L${pt(...meet(u1, n1, R))}${arc(R, 1, meet(u2, n2, R))}Z`;
    }
    paths.push({ d, index: i });
  }
  return paths;
}

/** Where each copy of your own objects goes in a ring: the center of the copy and the angle it faces (degrees clockwise from the top). */
export function radialCopies(spec: { count: number; inner: number; start?: number; sweep?: number }, R: number): { x: number; y: number; angle: number; index: number }[] {
  const count = Math.max(1, Math.min(360, Math.round(spec.count || 1)));
  const delta = Math.max(1, Math.min(360, spec.sweep ?? 360)) / count;
  const rm = (R + Math.max(0, Math.min(spec.inner, R))) / 2;
  return Array.from({ length: count }, (_, index) => {
    const angle = (spec.start ?? 0) + delta * (index + 0.5);
    const [ux, uy] = out(angle);
    return { x: ux * rm, y: uy * rm, angle, index };
  });
}
