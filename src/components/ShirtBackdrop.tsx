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

export function ShirtBackdrop({ w, color }: { w: number; h: number; color: string }) {
  const P = ([x, y]: [number, number]) => `${(ux(x) * w).toFixed(1)} ${(uy(y) * w).toFixed(1)}`;
  const L = (pts: [number, number][]) => pts.map((p, i) => `${i ? "L" : "M"}${P(p)}`).join("");
  const body = `${L([[465, 130], [318, 178], [92, 325], [222, 523], [315, 458], [315, 945], [865, 945], [865, 460], [958, 523], [1087, 325], [862, 178], [713, 130]])}Q${P([589, 226])} ${P([465, 130])}Z`;
  const collar = `M${P([470, 148])}Q${P([589, 252])} ${P([708, 148])}`;
  const edge = { fill: "none", stroke: "#000", strokeOpacity: 0.55, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const fine = { ...edge, strokeOpacity: 0.3, strokeWidth: 1.2 };
  const noteY = (uy(945) + 0.28) * w;
  return (
    <g pointerEvents="none" aria-hidden="true">
      <path d={body} fill={color} />
      {/* Fabric shading: a little darker toward the hem and sleeves. */}
      <path d={body} fill="#000" fillOpacity="0.04" />
      <path d={body} {...edge} strokeWidth={2.2} />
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
