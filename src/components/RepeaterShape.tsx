import type { DesignItem, RecordMeta, RecordRow } from "../types";
import { radialCopies, radialPaths } from "../lib/radial";
import { linearCopies, sourceSize } from "../lib/repeater";
import { PX_PER_IN } from "../lib/data";
import { ItemShape } from "./ItemShape";

type Props = { item: DesignItem; w: number; h: number; strokePx: number; dash: object; record: RecordRow; meta: RecordMeta };

/** A repeater: built-in shapes or your own objects, copied around a circle or along a line. */
export function RepeaterShape({ item, w, h, strokePx, dash, record, meta }: Props) {
  const spec = item.repeater;
  if (!spec) return null;
  const px = (inches?: number) => (inches ?? 0) * PX_PER_IN;
  const stroke = item.stroke && item.stroke !== "none" ? item.stroke : "none";
  const fillFor = (index: number) => (index % 2 === 1 && spec.fill2) || item.fill || "none";
  const objects = spec.shape === "objects";
  const size = sourceSize(spec.source);
  const copy = (key: number, transform: string) => (
    <g key={key} transform={transform}>
      {(spec.source ?? []).map((child) => <ItemShape key={child.id} item={child} record={record} meta={meta} />)}
    </g>
  );

  if (spec.mode === "linear") {
    const inset = strokePx / 2;
    const cw = objects ? size.w * PX_PER_IN : Math.max(0, h - strokePx);
    const ch = objects ? size.h * PX_PER_IN : cw;
    const spots = linearCopies({ ...spec, gap: px(spec.gap), rowGap: spec.rowGap === undefined ? undefined : px(spec.rowGap), rows: objects ? spec.rows : 1 }, objects ? w : w - strokePx, h, cw, ch);
    return (
      <g>
        {spots.map((s) => objects
          ? copy(s.index, `translate(${s.x} ${s.y})`)
          : <rect key={s.index} x={s.x + inset} y={s.y} width={cw} height={ch} rx={spec.shape === "circle" ? cw / 2 : Math.min(px(spec.corner), cw / 2)}
              fill={fillFor(s.index)} stroke={stroke} strokeWidth={strokePx} {...dash} />)}
      </g>
    );
  }

  const R = Math.max(0, Math.min(w, h) / 2 - strokePx / 2);
  if (objects) {
    return (
      <g transform={`translate(${w / 2} ${h / 2})`}>
        {radialCopies({ ...spec, inner: px(spec.inner) }, R).map((c) =>
          copy(c.index, `translate(${c.x} ${c.y}) rotate(${spec.turn === false ? 0 : c.angle}) translate(${-size.w * PX_PER_IN / 2} ${-size.h * PX_PER_IN / 2})`))}
      </g>
    );
  }
  const paths = radialPaths({ ...spec, shape: spec.shape === "circle" ? "circle" : "wedge", inner: px(spec.inner), gap: px(spec.gap), corner: px(spec.corner) }, R);
  return (
    <g transform={`translate(${w / 2} ${h / 2})`}>
      {paths.map((p) => (
        <path key={p.index} d={p.d} fillRule={p.evenodd ? "evenodd" : undefined} fill={fillFor(p.index)} stroke={stroke} strokeWidth={strokePx} strokeLinejoin="round" {...dash} />
      ))}
    </g>
  );
}
