import { useId } from "react";
import { DESIGN } from "../lib/designColors";

/**
 * A pressed-pin button, lit from the upper left, drawn over the face of a round card. The face is a shallow dome (bright toward the light,
 * darker away from it), the crimped rim is a bevel (lit on its outer upper-left, shadowed lower-right), a glossy highlight sits where the
 * light hits, and the button throws a soft shadow toward the lower right. Pure SVG, so it needs no picture and scales with the card.
 */
export function ButtonShading({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const rim = r * 0.1;                       // width of the crimped rim
  return (
    <g pointerEvents="none" aria-hidden="true">
      <defs>
        {/* The dome: light from the upper left, shade toward the lower right. */}
        <radialGradient id={`${id}d`} cx="50%" cy="50%" r="72%" fx="32%" fy="26%">
          <stop offset="0" stopColor={DESIGN.white} stopOpacity="0.3" />
          <stop offset="0.45" stopColor={DESIGN.white} stopOpacity="0.04" />
          <stop offset="0.75" stopColor={DESIGN.black} stopOpacity="0.12" />
          <stop offset="1" stopColor={DESIGN.black} stopOpacity="0.42" />
        </radialGradient>
        {/* The rim: bright on the side facing the light, dark on the far side. */}
        <linearGradient id={`${id}r`} x1="0.15" y1="0.1" x2="0.85" y2="0.9">
          <stop offset="0" stopColor={DESIGN.white} stopOpacity="0.95" />
          <stop offset="0.45" stopColor={DESIGN.white} stopOpacity="0.25" />
          <stop offset="0.55" stopColor={DESIGN.black} stopOpacity="0.2" />
          <stop offset="1" stopColor={DESIGN.black} stopOpacity="0.75" />
        </linearGradient>
        <radialGradient id={`${id}g`}><stop offset="0" stopColor={DESIGN.white} stopOpacity="0.55" /><stop offset="0.5" stopColor={DESIGN.white} stopOpacity="0.2" /><stop offset="1" stopColor={DESIGN.white} stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}b`} cx="50%" cy="50%" r="50%" fx="72%" fy="76%"><stop offset="0.7" stopColor={DESIGN.white} stopOpacity="0" /><stop offset="0.93" stopColor={DESIGN.white} stopOpacity="0.16" /><stop offset="1" stopColor={DESIGN.white} stopOpacity="0" /></radialGradient>
        {/* The cast shadow is a soft-edged gradient, not a blur filter: Safari cuts a blurred shape inside a mask off at its box. */}
        <radialGradient id={`${id}s`} cx="50%" cy="50%" r="50%"><stop offset="0.8" stopColor={DESIGN.black} stopOpacity="0.42" /><stop offset="0.86" stopColor={DESIGN.black} stopOpacity="0.28" /><stop offset="0.94" stopColor={DESIGN.black} stopOpacity="0.07" /><stop offset="1" stopColor={DESIGN.black} stopOpacity="0" /></radialGradient>
        {/* The rim fades out toward the face, so it has no hard inner line. */}
        <radialGradient id={`${id}f`} cx="50%" cy="50%" r="50%"><stop offset="0.9" stopColor={DESIGN.white} stopOpacity="0" /><stop offset="0.985" stopColor={DESIGN.white} stopOpacity="1" /></radialGradient>
        <mask id={`${id}n`} maskUnits="userSpaceOnUse" x={cx - r} y={cy - r} width={r * 2} height={r * 2}><circle cx={cx} cy={cy} r={r} fill={`url(#${id}f)`} /></mask>
        {/* The shadow shows only outside the face. */}
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x={cx - r * 2} y={cy - r * 2} width={r * 4} height={r * 4}><rect x={cx - r * 2} y={cy - r * 2} width={r * 4} height={r * 4} fill={DESIGN.white} /><circle cx={cx} cy={cy} r={r * 0.995} fill={DESIGN.black} /></mask>
        <clipPath id={`${id}c`}><circle cx={cx} cy={cy} r={r} /></clipPath>
      </defs>
      {/* Cast shadow: only the part that falls outside the face, offset away from the light. */}
      <g mask={`url(#${id}m)`}><circle cx={cx + r * 0.05} cy={cy + r * 0.075} r={r * 1.2} fill={`url(#${id}s)`} /></g>
      <g clipPath={`url(#${id}c)`}>
        <circle cx={cx} cy={cy} r={r} fill={`url(#${id}d)`} />
        <circle cx={cx} cy={cy} r={r} fill={`url(#${id}b)`} />
        {/* Glossy highlight where the light strikes. */}
        <ellipse cx={cx - r * 0.34} cy={cy - r * 0.4} rx={r * 0.42} ry={r * 0.23} transform={`rotate(-38 ${cx - r * 0.34} ${cy - r * 0.4})`} fill={`url(#${id}g)`} />
        <ellipse cx={cx - r * 0.5} cy={cy - r * 0.3} rx={r * 0.05} ry={r * 0.03} transform={`rotate(-38 ${cx - r * 0.5} ${cy - r * 0.3})`} fill={DESIGN.white} opacity="0.45" />
      </g>
      {/* The crimped rim as a soft bevel (no line between it and the face). */}
      <circle cx={cx} cy={cy} r={r - rim / 2} fill="none" stroke={`url(#${id}r)`} strokeWidth={rim} mask={`url(#${id}n)`} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={DESIGN.black} strokeOpacity="0.2" strokeWidth={Math.max(0.5, r * 0.005)} />
    </g>
  );
}
