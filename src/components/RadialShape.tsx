import type { CSSProperties } from "react";
import type { DesignItem } from "../types";
import { radialPaths } from "../lib/radial";
import { PX_PER_IN } from "../lib/data";

/** A radial pattern: wedges, pie slices or circles repeated evenly around the center of the box. */
export function RadialShape({ item, w, h, strokePx, dash }: { item: DesignItem; w: number; h: number; strokePx: number; dash: CSSProperties | Record<string, unknown> }) {
  const spec = item.radial;
  if (!spec) return null;
  const R = Math.max(0, Math.min(w, h) / 2 - strokePx / 2);
  const px = (inches?: number) => (inches ?? 0) * PX_PER_IN;
  const paths = radialPaths({ ...spec, inner: px(spec.inner), gap: px(spec.gap), corner: px(spec.corner) }, R);
  const stroke = item.stroke && item.stroke !== "none" ? item.stroke : "none";
  return (
    <g transform={`translate(${w / 2} ${h / 2})`}>
      {paths.map((p) => (
        <path key={p.index} d={p.d} fillRule={p.evenodd ? "evenodd" : undefined}
          fill={(p.index % 2 === 1 && spec.fill2) || item.fill || "none"} stroke={stroke} strokeWidth={strokePx} strokeLinejoin="round" {...(dash as object)} />
      ))}
    </g>
  );
}
