/**
 * A plain crew-neck T-shirt behind a card, in the color of the fabric, with the card on the chest. The outline is traced from a flat
 * T-shirt drawing (short sleeves, a ribbed collar, hemmed cuffs and bottom). Points are in drawing pixels and map to card widths, so
 * the shirt follows the card's size. Drawn behind the artwork, never printed. Shirt sizes differ, so the picture says so.
 */
import { useId } from "react";
import { PX_PER_IN } from "../lib/data";
import { shirtPoint, shirtScale, shirtChest, shirtSizeLabel, CENTER_PX, type ShirtFit } from "../lib/shirt";
import { DESIGN } from "../lib/designColors";

export function ShirtBackdrop({ w, color, fit }: { w: number; h: number; color: string; fit?: ShirtFit }) {
  const wIn = w / PX_PER_IN; // the shirt keeps its real size; only the design on it changes
  const P = ([x, y]: [number, number]) => { const [X, Y] = shirtPoint(x, y, wIn, fit); return `${(X * PX_PER_IN).toFixed(1)} ${(Y * PX_PER_IN).toFixed(1)}`; };
  const L = (pts: [number, number][]) => pts.map((p, i) => `${i ? "L" : "M"}${P(p)}`).join("");
  const body = `${L([[465, 130], [318, 178], [92, 325], [222, 523], [315, 458], [315, 945], [865, 945], [865, 460], [958, 523], [1087, 325], [862, 178], [713, 130]])}Q${P([589, 226])} ${P([465, 130])}Z`;
  const collar = `M${P([470, 148])}Q${P([589, 252])} ${P([708, 148])}`;
  const edge = { fill: "none", stroke: DESIGN.black, strokeOpacity: 0.55, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const fine = { ...edge, strokeOpacity: 0.3, strokeWidth: 1.2 };
  const id = useId().replace(/[^a-zA-Z0-9]/g, ""), u = (shirtScale(fit) * PX_PER_IN * 550) / 1008; // soft effects keep the look they had when the body was 1008 px wide
  const noteY = (shirtPoint(0, 945, wIn, fit)[1] + 1) * PX_PER_IN;
  return (
    <g pointerEvents="none" aria-hidden="true">
      <defs>
        <clipPath id={`${id}c`}><path d={body} /></clipPath>
        <filter id={`${id}s`} x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx={0} dy={12 * u} stdDeviation={12 * u} floodColor={DESIGN.black} floodOpacity="0.42" /></filter>
        <filter id={`${id}b`} x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation={4.4 * u} /></filter>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={DESIGN.white} stopOpacity="0.07" /><stop offset="0.55" stopColor={DESIGN.white} stopOpacity="0" /><stop offset="1" stopColor={DESIGN.black} stopOpacity="0.09" /></linearGradient>
      </defs>
      {/* It lies on a surface: a soft shadow under the whole shirt. */}
      <path d={body} fill={color} filter={`url(#${id}s)`} />
      <path d={body} fill={`url(#${id}g)`} />
      {/* A soft bevel: the edge is lit along the top left and shaded along the bottom right, so the fabric has a little thickness. */}
      <g clipPath={`url(#${id}c)`}>
        <path d={body} fill="none" stroke={DESIGN.white} strokeOpacity="0.38" strokeWidth={16 * u} strokeLinejoin="round" filter={`url(#${id}b)`} transform={`translate(${3.5 * u} ${3.5 * u})`} />
        <path d={body} fill="none" stroke={DESIGN.black} strokeOpacity="0.18" strokeWidth={16 * u} strokeLinejoin="round" filter={`url(#${id}b)`} transform={`translate(${-3.5 * u} ${-3.5 * u})`} />
      </g>
      <path d={body} {...edge} strokeWidth={1.6 * u} strokeOpacity={0.35} />
      {/* The ribbed collar and its trim. */}
      <path d={`${collar}L${P([713, 132])}Q${P([589, 226])} ${P([465, 132])}Z`} fill={DESIGN.black} fillOpacity="0.07" />
      <path d={collar} {...fine} />
      {/* Sleeve seams from the shoulder to the underarm. */}
      <path d={`M${P([318, 178])}Q${P([352, 318])} ${P([315, 458])}`} {...fine} />
      <path d={`M${P([862, 178])}Q${P([828, 318])} ${P([865, 460])}`} {...fine} />
      {/* Cuffs and the hem: a thin band along each edge. */}
      <path d={`M${P([108, 322])}L${P([236, 509])}`} {...fine} />
      <path d={`M${P([1071, 322])}L${P([944, 509])}`} {...fine} />
      <path d={`M${P([316, 915])}L${P([864, 915])}`} {...fine} />
      <text x={shirtPoint(CENTER_PX, 0, wIn, fit)[0] * PX_PER_IN} y={noteY} textAnchor="middle" fontSize={36 * u} style={{ fill: "var(--ink-3)" }} fontFamily="Inter, Arial, sans-serif">{`Shown at real size: ${shirtSizeLabel(fit)}, about ${shirtChest(fit)} in across the chest`}</text>
    </g>
  );
}
