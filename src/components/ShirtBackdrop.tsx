/**
 * A plain T-shirt behind a card, in the color of the fabric, with the card sitting on the chest (card pixel space, so it follows the
 * card's size). Drawn behind the artwork, never printed. Shirt sizes differ, so the picture says so.
 */
export function ShirtBackdrop({ w, h, color }: { w: number; h: number; color: string }) {
  const p = (x: number, y: number) => `${(x * w).toFixed(1)} ${(y * w).toFixed(1)}`;
  const body = `M${p(0.15, -0.62)}Q${p(0.5, -0.28)} ${p(0.85, -0.62)}L${p(1.8, -0.55)}L${p(2.45, -0.1)}L${p(2.2, 0.32)}L${p(2.0, 0.15)}L${p(2.0, 2.3)}L${p(-1.0, 2.3)}L${p(-1.0, 0.15)}L${p(-1.2, 0.32)}L${p(-1.45, -0.1)}L${p(-0.8, -0.55)}Z`;
  return (
    <g pointerEvents="none" aria-hidden="true">
      <path d={body} fill={color} stroke="#000" strokeOpacity="0.18" strokeWidth="2" strokeLinejoin="round" />
      <path d={`M${p(0.15, -0.62)}Q${p(0.5, -0.28)} ${p(0.85, -0.62)}`} fill="none" stroke="#000" strokeOpacity="0.22" strokeWidth="5" strokeLinecap="round" />
      <path d={`M${p(2.0, 2.3)}H${p(-1.0, 2.3)}`} stroke="#000" strokeOpacity="0.1" strokeWidth="4" />
      <rect x={-0.01 * w} y={-0.01 * h} width={w * 1.02} height={h * 1.02} fill="none" stroke="#000" strokeOpacity="0.2" strokeWidth="1" strokeDasharray="5 4" />
      <text x={w / 2} y={2.52 * w} textAnchor="middle" fontSize={w * 0.055} fill="#66736b" fontFamily="Inter, Arial, sans-serif">*Actual shirt size may vary</text>
    </g>
  );
}
