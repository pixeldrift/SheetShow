import { useId } from "react";

/**
 * A pressed-pin button, lit from the upper left, drawn over the face of a round card. The face is a shallow dome (bright toward the light,
 * darker away from it), the crimped rim is a bevel (lit on its outer upper-left, shadowed lower-right), a glossy highlight sits where the
 * light hits, and the button throws a soft shadow toward the lower right. Pure SVG, so it needs no picture and scales with the card.
 */
export function ButtonShading({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const rim = r * 0.07;                       // width of the crimped rim
  const inner = r - rim;
  return (
    <g pointerEvents="none" aria-hidden="true">
      <defs>
        {/* The dome: light from the upper left, shade toward the lower right. */}
        <radialGradient id={`${id}d`} cx="50%" cy="50%" r="72%" fx="32%" fy="26%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.4" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.04" />
          <stop offset="0.75" stopColor="#000" stopOpacity="0.12" />
          <stop offset="1" stopColor="#000" stopOpacity="0.42" />
        </radialGradient>
        {/* The rim: bright on the side facing the light, dark on the far side. */}
        <linearGradient id={`${id}r`} x1="0.15" y1="0.1" x2="0.85" y2="0.9">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.25" />
          <stop offset="0.55" stopColor="#000" stopOpacity="0.2" />
          <stop offset="1" stopColor="#000" stopOpacity="0.75" />
        </linearGradient>
        <linearGradient id={`${id}i`} x1="0.15" y1="0.1" x2="0.85" y2="0.9">
          <stop offset="0" stopColor="#000" stopOpacity="0.5" />
          <stop offset="0.5" stopColor="#000" stopOpacity="0.05" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.5" />
        </linearGradient>
        <radialGradient id={`${id}g`}><stop offset="0" stopColor="#fff" stopOpacity="0.85" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.3" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}b`} cx="50%" cy="50%" r="50%" fx="72%" fy="76%"><stop offset="0.7" stopColor="#fff" stopOpacity="0" /><stop offset="0.93" stopColor="#fff" stopOpacity="0.16" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <filter id={`${id}s`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={r * 0.045} /></filter>
        {/* The shadow shows only outside the face. */}
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x={cx - r * 2} y={cy - r * 2} width={r * 4} height={r * 4}><rect x={cx - r * 2} y={cy - r * 2} width={r * 4} height={r * 4} fill="#fff" /><circle cx={cx} cy={cy} r={r * 0.995} fill="#000" /></mask>
        <clipPath id={`${id}c`}><circle cx={cx} cy={cy} r={r} /></clipPath>
      </defs>
      {/* Cast shadow: only the part that falls outside the face, offset away from the light. */}
      <g mask={`url(#${id}m)`}><circle cx={cx + r * 0.05} cy={cy + r * 0.075} r={r} fill="#000" opacity="0.4" filter={`url(#${id}s)`} /></g>
      <g clipPath={`url(#${id}c)`}>
        <circle cx={cx} cy={cy} r={r} fill={`url(#${id}d)`} />
        <circle cx={cx} cy={cy} r={r} fill={`url(#${id}b)`} />
        {/* Glossy highlight where the light strikes. */}
        <ellipse cx={cx - r * 0.34} cy={cy - r * 0.4} rx={r * 0.42} ry={r * 0.23} transform={`rotate(-38 ${cx - r * 0.34} ${cy - r * 0.4})`} fill={`url(#${id}g)`} />
        <ellipse cx={cx - r * 0.5} cy={cy - r * 0.3} rx={r * 0.05} ry={r * 0.03} transform={`rotate(-38 ${cx - r * 0.5} ${cy - r * 0.3})`} fill="#fff" opacity="0.7" />
      </g>
      {/* The crimped rim as a bevel, and a hairline where the face meets it. */}
      <circle cx={cx} cy={cy} r={r - rim / 2} fill="none" stroke={`url(#${id}r)`} strokeWidth={rim} />
      <circle cx={cx} cy={cy} r={inner} fill="none" stroke={`url(#${id}i)`} strokeWidth={Math.max(1, r * 0.016)} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth={Math.max(0.75, r * 0.008)} />
    </g>
  );
}
