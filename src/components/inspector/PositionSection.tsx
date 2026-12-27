import { normalizeAngle } from "../../lib/multi";
import { FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw, X } from "lucide-react";
import { NumberField, Pair, Section } from "../Fields";
import { SizePair } from "../SizePair";
import { linePoints, lineFromPoints } from "../../lib/line";
import type { ObjectCtx } from "./objectContext";

export function PositionSection({ c }: { c: ObjectCtx }) {
  const { item, multi, patch } = c;
  return (
    <>
      {item.type === "line" && !multi ? (() => {
        const { a, b } = linePoints(item);
        const move = (which: "a" | "b", axis: "x" | "y", value: number) => patch(lineFromPoints(which === "a" ? { ...a, [axis]: value } : a, which === "b" ? { ...b, [axis]: value } : b));
        return (
          <Section title="POSITION">
            <div className="two-col">
              <Pair label="Start X (inches)"><NumberField value={Number(a.x.toFixed(3))} onChange={(n) => move("a", "x", n)} /></Pair>
              <Pair label="Start Y (inches)"><NumberField value={Number(a.y.toFixed(3))} onChange={(n) => move("a", "y", n)} /></Pair>
              <Pair label="End X (inches)"><NumberField value={Number(b.x.toFixed(3))} onChange={(n) => move("b", "x", n)} /></Pair>
              <Pair label="End Y (inches)"><NumberField value={Number(b.y.toFixed(3))} onChange={(n) => move("b", "y", n)} /></Pair>
            </div>
            <p className="hint">Drag either end on the canvas to move it. Hold Shift to keep the angle to 15° steps.</p>
          </Section>
        );
      })() : (
      <Section title="POSITION & SIZE">
        <SizePair width={item.w} height={item.h} locked={item.lockAspect ?? item.type === "image"} onLock={(v) => patch({ lockAspect: v })} widthProp="w" heightProp="h"
          onChange={({ width, height }) => patch({ ...(width !== undefined ? { w: width } : null), ...(height !== undefined ? { h: height } : null) })} />
        <div className="two-col">
          {!multi && <Pair label="X"><NumberField value={item.x} onChange={(n) => patch({ x: n })} /></Pair>}
          {!multi && <Pair label="Y"><NumberField value={item.y} onChange={(n) => patch({ y: n })} /></Pair>}
        </div>
        {!multi && <div className="rotation-row">
          <Pair label="Rotation"><NumberField value={item.rotation ?? 0} min={-360} max={360} step={1} places={1} unit="°" onChange={(n) => patch({ rotation: n })} /></Pair>
          <button title="Rotate 90° counter-clockwise" aria-label="Rotate 90° counter-clockwise" onClick={() => patch({ rotation: normalizeAngle((item.rotation ?? 0) - 90) }, `rot:${item.id}`)}><RotateCcw size={16} /></button>
          <button title="Rotate 90° clockwise" aria-label="Rotate 90° clockwise" onClick={() => patch({ rotation: normalizeAngle((item.rotation ?? 0) + 90) }, `rot:${item.id}`)}><RotateCw size={16} /></button>
        </div>}
        <div className="rotation-row flip-row">
          <span className="flip-label">Mirror</span>
          <button title="Mirror left to right" aria-label="Mirror left to right" aria-pressed={!!item.flipX} className={item.flipX ? "on" : ""} onClick={() => patch({ flipX: item.flipX ? undefined : true })}><FlipHorizontal2 size={16} /></button>
          <button title="Mirror top to bottom" aria-label="Mirror top to bottom" aria-pressed={!!item.flipY} className={item.flipY ? "on" : ""} onClick={() => patch({ flipY: item.flipY ? undefined : true })}><FlipVertical2 size={16} /></button>
        </div>
      </Section>
      )}
    </>
  );
}
