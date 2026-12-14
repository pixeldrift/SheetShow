/**
 * A plain crew-neck T-shirt behind a card, in the color of the fabric, with the card on the chest. The outline is traced from a flat
 * T-shirt drawing (short sleeves, a ribbed collar, hemmed cuffs and bottom). Points are in drawing pixels and map to card widths, so
 * the shirt follows the card's size. Drawn behind the artwork, never printed. Shirt sizes differ, so the picture says so.
 */
const K = 2.1 / 550; // card widths per drawing pixel (the body is 2.1 card widths across)
const ux = (px: number) => (px - 315) * K - 0.55;
const uy = (py: number) => (py - 300) * K;

/** How far the shirt reaches around the card, in card widths: left, right, top and bottom (including the note). */
export const SHIRT_BOX = { x0: ux(92), x1: ux(1087), y0: uy(130), y1: uy(945) + 0.5 };
/** The room a shirt needs around a card of this width (inches): wide enough, and tall enough to keep the card centered. */
export const shirtExtent = (w: number) => ({ w: (SHIRT_BOX.x1 - SHIRT_BOX.x0) * w, h: 2 * Math.max(0.5 - SHIRT_BOX.y0, SHIRT_BOX.y1 - 0.5) * w });

import { useId } from "react";

export function ShirtBackdrop({ w, color }: { w: number; h: number; color: string }) {
  const P = ([x, y]: [number, number]) => `${(ux(x) * w).toFixed(1)} ${(uy(y) * w).toFixed(1)}`;
  const L = (pts: [number, number][]) => pts.map((p, i) => `${i ? "L" : "M"}${P(p)}`).join("");
  const body = `${L([[465, 130], [318, 178], [92, 325], [222, 523], [315, 458], [315, 945], [865, 945], [865, 460], [958, 523], [1087, 325], [862, 178], [713, 130]])}Q${P([589, 226])} ${P([465, 130])}Z`;
  const collar = `M${P([470, 148])}Q${P([589, 252])} ${P([708, 148])}`;
  const edge = { fill: "none", stroke: "#000", strokeOpacity: 0.55, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const fine = { ...edge, strokeOpacity: 0.3, strokeWidth: 1.2 };
  const id = useId().replace(/[^a-zA-Z0-9]/g, ""), u = w / 480; // u: a card pixel at the default size, so the soft effects scale with the card
  const noteY = (uy(945) + 0.28) * w;
  return (
    <g pointerEvents="none" aria-hidden="true">
      <defs>
        <clipPath id={`${id}c`}><path d={body} /></clipPath>
        <filter id={`${id}s`} x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx={0} dy={12 * u} stdDeviation={12 * u} floodColor="#1c2a22" floodOpacity="0.42" /></filter>
        <filter id={`${id}b`} x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation={4.4 * u} /></filter>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.07" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.09" /></linearGradient>
      </defs>
      {/* It lies on a surface: a soft shadow under the whole shirt. */}
      <path d={body} fill={color} filter={`url(#${id}s)`} />
      <path d={body} fill={`url(#${id}g)`} />
      {/* A soft bevel: the edge is lit along the top left and shaded along the bottom right, so the fabric has a little thickness. */}
      <g clipPath={`url(#${id}c)`}>
        <path d={body} fill="none" stroke="#fff" strokeOpacity="0.38" strokeWidth={16 * u} strokeLinejoin="round" filter={`url(#${id}b)`} transform={`translate(${3.5 * u} ${3.5 * u})`} />
        <path d={body} fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth={16 * u} strokeLinejoin="round" filter={`url(#${id}b)`} transform={`translate(${-3.5 * u} ${-3.5 * u})`} />
      </g>
      <path d={body} {...edge} strokeWidth={1.6 * u} strokeOpacity={0.35} />
      {/* The ribbed collar and its trim. */}
      <path d={`${collar}L${P([713, 132])}Q${P([589, 226])} ${P([465, 132])}Z`} fill="#000" fillOpacity="0.07" />
      <path d={collar} {...fine} />
      {/* Sleeve seams from the shoulder to the underarm. */}
      <path d={`M${P([318, 178])}Q${P([352, 318])} ${P([315, 458])}`} {...fine} />
      <path d={`M${P([862, 178])}Q${P([828, 318])} ${P([865, 460])}`} {...fine} />
      {/* Cuffs and the hem: a thin band along each edge. */}
      <path d={`M${P([108, 322])}L${P([236, 509])}`} {...fine} />
      <path d={`M${P([1071, 322])}L${P([944, 509])}`} {...fine} />
      <path d={`M${P([316, 915])}L${P([864, 915])}`} {...fine} />
      <text x={ux(589 ) * w} y={noteY} textAnchor="middle" fontSize={w * 0.075} fill="#66736b" fontFamily="Inter, Arial, sans-serif">*Actual shirt size may vary</text>
    </g>
  );
}
