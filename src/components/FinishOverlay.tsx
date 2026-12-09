import { useId } from "react";
import type { Finish } from "../lib/finish";
import { LANYARD_SLOT } from "../lib/finish";
import { PX_PER_IN } from "../lib/data";
import { ButtonShading } from "./ButtonShading";

/**
 * The physical look drawn over the face of a card, in the card's own pixel space (0,0 to w,h). Pure SVG, drawn over the artwork
 * and ignoring clicks, so it never changes what prints and never gets in the way of editing.
 */
export function FinishOverlay({ finish, w, h }: { finish: Finish; w: number; h: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  if (finish === "plain") return null;
  if (finish === "button") return <ButtonShading cx={w / 2} cy={h / 2} r={w / 2} />;
  const edge = Math.max(1.5, Math.min(w, h) * 0.012);
  const paper = (
    <>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.28" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.07" /></linearGradient>
        <filter id={`${id}g`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.5 0" /></filter>
      </defs>
      <rect width={w} height={h} fill={`url(#${id}s)`} />
      <rect width={w} height={h} filter={`url(#${id}g)`} opacity="0.12" />
      {/* The thickness of the stock: a lit edge at the top left and a darker one at the bottom right. */}
      <path d={`M0 ${h}V0H${w}`} fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth={edge} />
      <path d={`M${w} 0V${h}H0`} fill="none" stroke="#000" strokeOpacity="0.22" strokeWidth={edge} />
    </>
  );
  if (finish === "card") return <g pointerEvents="none" aria-hidden="true">{paper}</g>;
  if (finish === "badge") {
    const sw = LANYARD_SLOT.w * PX_PER_IN, sh = LANYARD_SLOT.h * PX_PER_IN, x = (w - sw) / 2, y = LANYARD_SLOT.top * PX_PER_IN;
    return (
      <g pointerEvents="none" aria-hidden="true">
        {paper}
        {/* A punched slot: the backdrop shows through, with a shadow inside its top edge. */}
        <rect x={x} y={y} width={sw} height={sh} rx={sh / 2} fill="#e4e7e0" stroke="#000" strokeOpacity="0.35" strokeWidth="1" />
        <path d={`M${x + sh / 2} ${y + 1.5}H${x + sw - sh / 2}`} stroke="#000" strokeOpacity="0.25" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }
  // Sticker: a glossy band across the top and a curled bottom-right corner that lifts to show the backing.
  const c = Math.min(w, h) * 0.2;
  return (
    <g pointerEvents="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}f`} x1="1" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#f7f6f2" /><stop offset="1" stopColor="#cfccc3" /></linearGradient>
        <filter id={`${id}d`} x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="-1.5" dy="-1.5" stdDeviation="2.5" floodColor="#000" floodOpacity="0.3" /></filter>
      </defs>
      <rect width={w} height={h * 0.45} fill={`url(#${id}t)`} />
      <path d={`M0 ${h}V0H${w}`} fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth={edge} />
      <polygon points={`${w - c},${h} ${w},${h - c} ${w},${h}`} fill="#e2dfd7" />
      <polygon points={`${w - c},${h} ${w},${h - c} ${w - c},${h - c}`} fill={`url(#${id}f)`} filter={`url(#${id}d)`} />
    </g>
  );
}
