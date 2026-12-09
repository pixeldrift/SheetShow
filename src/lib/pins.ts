import type { Placement } from "../types";

/**
 * Round pin-back buttons. `face` is the finished face (the template); `cut` is the circle of artwork to print, which wraps around
 * the edge onto the back. The wrap is the bleed: (cut − face) ÷ 2. These are the common sizes; the bleed stays editable.
 */
/** `mm` is the size machines and suppliers quote in millimeters (the face, rounded to the usual button sizes). */
export type PinSize = { face: number; cut: number; mm: number };
export const PIN_SIZES: PinSize[] = [
  { face: 1, cut: 1.5, mm: 25 },
  { face: 1.25, cut: 1.75, mm: 32 },
  { face: 1.5, cut: 2, mm: 37 },
  { face: 2.25, cut: 3, mm: 58 },
  { face: 3, cut: 3.75, mm: 75 },
];
export const pinWrap = (s: PinSize) => Number(((s.cut - s.face) / 2).toFixed(4));
/** "1¼″" style names for the gallery. */
export const pinName = (face: number) => `${face}″`.replace(/\.25″$/, "¼″").replace(/\.5″$/, "½″").replace(/\.75″$/, "¾″");
/** Inches to whole millimeters, for the cut circle and sizes with no machine name. */
export const mmOf = (inches: number) => Math.round(inches * 25.4);
/** "2¼″ (58 mm)": a button size in both units. */
export const pinSizeText = (s: PinSize) => `${pinName(s.face)} (${s.mm} mm)`;

/**
 * Packs as many circles as fit on a page, trying square rows and tightly nested (offset) rows and keeping the larger count.
 * Each circle is `cut` wide including its bleed ring, with `gap` between neighbors; `x`/`y` are the corner of the finished face's square.
 */
export function packCircles(pageW: number, pageH: number, size: PinSize, margin = 0.25, gap = 0.05): Placement[] {
  const D = size.cut, step = D + gap, off = (D - size.face) / 2;
  const best = (nested: boolean): { x: number; y: number }[] => {
    const out: { x: number; y: number }[] = [];
    const rowH = nested ? step * Math.sqrt(3) / 2 : step;
    for (let r = 0; ; r++) {
      const cy = margin + D / 2 + r * rowH;
      if (cy + D / 2 > pageH - margin + 1e-6) break;
      const shift = nested && r % 2 ? step / 2 : 0;
      for (let c = 0; ; c++) {
        const cx = margin + D / 2 + shift + c * step;
        if (cx + D / 2 > pageW - margin + 1e-6) break;
        out.push({ x: cx - D / 2 + off, y: cy - D / 2 + off });
      }
    }
    return out;
  };
  const a = best(false), b = best(true);
  const chosen = b.length > a.length ? b : a;
  return chosen.map((p, i) => ({ id: `g${i}`, x: Number(p.x.toFixed(4)), y: Number(p.y.toFixed(4)), number: i + 1 }));
}
