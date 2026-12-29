import { useId } from "react";
import type { Finish } from "../lib/finish";
import { LANYARD_SLOT } from "../lib/finish";
import { PX_PER_IN } from "../lib/data";
import { ButtonShading } from "./ButtonShading";
import { DESIGN } from "../lib/designColors";

/**
 * The physical look drawn over the face of a card, in the card's own pixel space (0,0 to w,h). Pure SVG, drawn over the artwork
 * and ignoring clicks, so it never changes what prints and never gets in the way of editing.
 */
export function FinishOverlay({ finish, w, h, radius = 0 }: { finish: Finish; w: number; h: number; /** Corner radius, inches. */ radius?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  if (finish === "plain" || finish === "shirt") return null; // a shirt sits behind the artwork (see ShirtBackdrop)
  if (finish === "button") return <ButtonShading cx={w / 2} cy={h / 2} r={w / 2} />;
  const edge = Math.max(1.5, Math.min(w, h) * 0.012), rx = Math.min(radius * PX_PER_IN, Math.min(w, h) / 2);
  const paper = (
    <>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={DESIGN.white} stopOpacity="0.2" /><stop offset="0.5" stopColor={DESIGN.white} stopOpacity="0" /><stop offset="1" stopColor={DESIGN.black} stopOpacity="0.04" /></linearGradient>
        {/* The edge: lit at the top left and darker at the bottom right, so the stock reads as having thickness. */}
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={DESIGN.white} stopOpacity="0.7" /><stop offset="0.45" stopColor={DESIGN.white} stopOpacity="0.1" /><stop offset="0.55" stopColor={DESIGN.black} stopOpacity="0.1" /><stop offset="1" stopColor={DESIGN.black} stopOpacity="0.3" /></linearGradient>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={DESIGN.white} stopOpacity="0.4" /><stop offset="1" stopColor={DESIGN.white} stopOpacity="0" /></linearGradient>
        <filter id={`${id}g`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.5 0" /></filter>
        <clipPath id={`${id}k`}><rect width={w} height={h} rx={rx} /></clipPath>
      </defs>
      <rect width={w} height={h} rx={rx} fill={`url(#${id}s)`} />
      {/* The grain is clipped to the rounded face: a filter fills its whole box, corners included. */}
      <g clipPath={`url(#${id}k)`}><rect width={w} height={h} filter={`url(#${id}g)`} opacity="0.06" /></g>
      {finish === "sticker" && <rect width={w} height={h * 0.45} rx={rx} fill={`url(#${id}t)`} />}
      <rect x={edge / 2} y={edge / 2} width={w - edge} height={h - edge} rx={Math.max(0, rx - edge / 2)} fill="none" stroke={`url(#${id}e)`} strokeWidth={edge} />
    </>
  );
  if (finish === "card" || finish === "sticker") return <g pointerEvents="none" aria-hidden="true">{paper}</g>;
  // Badge: the card look plus a punched slot (the backdrop shows through, with a shadow inside its top edge).
  const sw = LANYARD_SLOT.w * PX_PER_IN, sh = LANYARD_SLOT.h * PX_PER_IN, x = (w - sw) / 2, y = LANYARD_SLOT.top * PX_PER_IN;
  return (
    <g pointerEvents="none" aria-hidden="true">
      {paper}
      <rect x={x} y={y} width={sw} height={sh} rx={sh / 2} fill={DESIGN.slot} stroke={DESIGN.black} strokeOpacity="0.35" strokeWidth="1" />
      <path d={`M${x + sh / 2} ${y + 1.5}H${x + sw - sh / 2}`} stroke={DESIGN.black} strokeOpacity="0.25" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}
