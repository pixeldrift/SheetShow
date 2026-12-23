import { PX_PER_IN } from "../lib/data";

type Props = {
  axis: "x" | "y";
  /** Where the page's 0 sits along this ruler, in pixels from the ruler's start. */
  origin: number;
  /** How long the ruler is on screen, in pixels (the whole window edge, not just the page). */
  span: number;
  zoom: number;
  onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  onDoubleClick: () => void;
};

const fmt = (n: number) => String(Math.round(n * 1000) / 1000);

/** Ruler along one edge of the canvas window. It stays in view however far you zoom or pan, and its numbers are positions on the page. */
export function Ruler({ axis, origin, span, zoom, onPointerDown, onDoubleClick }: Props) {
  const ppi = PX_PER_IN * zoom;
  const minor = ppi >= 220 ? 0.125 : ppi >= 70 ? 0.25 : ppi >= 36 ? 0.5 : 1;
  const major = ppi >= 36 ? 1 : ppi >= 18 ? 2 : 5;
  const first = Math.ceil((-origin) / ppi / minor), last = Math.floor((span - origin) / ppi / minor);
  const ticks: { at: number; isMajor: boolean }[] = [];
  for (let i = first; i <= last && ticks.length < 600; i++) {
    const at = i * minor;
    ticks.push({ at, isMajor: Math.abs(at / major - Math.round(at / major)) < 1e-6 });
  }
  const horizontal = axis === "x";
  return (
    <div
      className={`ruler ruler-${horizontal ? "top" : "left"}`}
      data-no-pan
      onPointerDown={onPointerDown}
      onDoubleClick={onDoubleClick}
      title={horizontal ? "Drag down to add a guide · double-click for template/page setup" : "Drag right to add a guide · double-click for template/page setup"}
    >
      {ticks.map(({ at, isMajor }) => (
        <i key={at} className={isMajor ? "tick major" : "tick"} style={horizontal ? { left: origin + at * ppi } : { top: origin + at * ppi }}>
          {isMajor ? <b>{fmt(at)}</b> : null}
        </i>
      ))}
    </div>
  );
}
