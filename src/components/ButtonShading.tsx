import { useId } from "react";

/**
 * A pressed-pin look drawn over the face of a round button: a soft highlight at the upper left, a darkening toward the rim,
 * a thin bright bevel just inside the edge and a hairline shadow outside it. Pure SVG, so it needs no picture and scales with the card.
 */
export function ButtonShading({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <g pointerEvents="none" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}h`} cx="32%" cy="26%" r="62%"><stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.45" stopColor="#fff" stopOpacity="0.14" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}e`} cx="50%" cy="50%" r="50%"><stop offset="0.72" stopColor="#000" stopOpacity="0" /><stop offset="0.94" stopColor="#000" stopOpacity="0.18" /><stop offset="1" stopColor="#000" stopOpacity="0.34" /></radialGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.14" /></linearGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}s)`} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}e)`} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}h)`} />
      <circle cx={cx} cy={cy} r={r * 0.965} fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth={Math.max(1, r * 0.018)} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth={Math.max(0.75, r * 0.008)} />
    </g>
  );
}
