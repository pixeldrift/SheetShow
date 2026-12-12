import { useId } from "react";

/** A soft diagonal sheen across the face, so a card or sticker looks like glossy plastic. Preview only; never printed. */
export function GlossSheen({ w, h, radius = 0, round = false }: { w: number; h: number; radius?: number; round?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const shape = round ? <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} /> : <rect width={w} height={h} rx={radius} />;
  return (
    <g pointerEvents="none" aria-hidden="true">
      <defs>
        <clipPath id={`${id}c`}>{shape}</clipPath>
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2={h}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.38" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="0.36" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.26" />
          <stop offset="0.58" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.07" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect width={w} height={h} fill={`url(#${id}g)`} />
        <rect x={0.5} y={0.5} width={w - 1} height={h - 1} rx={round ? w / 2 : radius} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1" />
      </g>
    </g>
  );
}
