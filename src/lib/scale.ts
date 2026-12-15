import type { DesignItem, ItemPatch, RuleStyle } from "../types";
import type { Doc } from "./document";

/**
 * Resizing the whole template with everything on it: every length on every object grows or shrinks by the same factor, so the design
 * keeps its proportions. Percent corner rounding, text letter spacing (in em) and crops (fractions) already scale on their own.
 */
const len = (n: number, k: number) => Number((n * k).toFixed(4));
const pt = (n: number, k: number) => Number((n * k).toFixed(3));

const scaleRule = (style: RuleStyle | undefined, k: number): RuleStyle | undefined => {
  if (!style) return style;
  const out = { ...style };
  if (typeof out.fontSize === "number") out.fontSize = pt(out.fontSize, k);
  return out;
};

/** One object (or a patch of one: only the fields present change), scaled by `k`. */
export function scaleItem<T extends Partial<DesignItem> | ItemPatch>(item: T, k: number): T {
  const o: Record<string, unknown> = { ...item };
  const at = (keys: string[], f: (n: number) => number) => { for (const key of keys) if (typeof o[key] === "number") o[key] = f(o[key] as number); };
  at(["x", "y", "w", "h", "padding"], (n) => len(n, k));
  at(["fontSize", "minFontSize", "strokeWidth"], (n) => pt(n, k));
  if (Array.isArray(o.paddings)) o.paddings = (o.paddings as number[]).map((n) => len(n, k));
  if (o.radiusUnit === "px" || o.radiusUnit === "in") {
    const f = o.radiusUnit === "in" ? (n: number) => len(n, k) : (n: number) => pt(n, k);
    at(["radius"], f);
    if (Array.isArray(o.radii)) o.radii = (o.radii as number[]).map(f);
  }
  const shadow = o.shadow as DesignItem["shadow"] | null | undefined;
  if (shadow) o.shadow = { ...shadow, x: pt(shadow.x, k), y: pt(shadow.y, k), blur: pt(shadow.blur, k) };
  const runs = o.runs as DesignItem["runs"] | null | undefined;
  if (runs) o.runs = runs.map((r) => (r.style.fontSize ? { ...r, style: { ...r.style, fontSize: pt(r.style.fontSize, k) } } : r));
  const curve = o.curve as DesignItem["curve"] | null | undefined;
  if (curve?.from) o.curve = { ...curve, from: { w: len(curve.from.w, k), h: len(curve.from.h, k) } };
  const conditional = o.rules as DesignItem["rules"] | null | undefined;
  if (conditional) o.rules = conditional.map((r) => (r.effects.set ? { ...r, effects: { ...r.effects, set: scaleRule(r.effects.set, k) } } : r));
  const rep = o.repeater as DesignItem["repeater"] | null | undefined;
  if (rep) o.repeater = { ...rep, inner: len(rep.inner, k), ...(rep.gap !== undefined ? { gap: len(rep.gap, k) } : {}), ...(rep.corner !== undefined ? { corner: len(rep.corner, k) } : {}), ...(rep.source ? { source: rep.source.map((s) => scaleItem(s, k)) } : {}) };
  return o as T;
}

/** The whole document at `k` times its size: the template, every template's objects and every record's hand edits. */
export function scaleDoc(d: Doc, k: number): Doc {
  if (!(k > 0) || Math.abs(k - 1) < 1e-9) return d;
  const t = d.template;
  const margins = t.margins ? { top: len(t.margins.top, k), right: len(t.margins.right, k), bottom: len(t.margins.bottom, k), left: len(t.margins.left, k) } : undefined;
  return {
    ...d,
    template: { ...t, width: len(t.width, k), height: len(t.height, k), ...(margins ? { margins } : {}), ...(t.cornerRadius ? { cornerRadius: len(t.cornerRadius, k) } : {}) },
    items: Object.fromEntries(Object.entries(d.items).map(([id, list]) => [id, list.map((i) => scaleItem(i, k))])),
    overrides: Object.fromEntries(Object.entries(d.overrides).map(([rec, o]) => [rec, { ...o, items: Object.fromEntries(Object.entries(o.items).map(([id, patch]) => [id, scaleItem(patch, k)])) }])),
  };
}
