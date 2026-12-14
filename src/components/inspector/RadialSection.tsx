import type { DesignItem } from "../../types";
import type { RadialSpec } from "../../lib/radial";
import { ColorChip } from "../ItemStyleSections";
import { NumberField, Pair, Section } from "../Fields";

type Patch = (patch: Partial<DesignItem>, key?: string) => void;

/** The inspector for a radial pattern: how many, the inner and outer radius, spacing, corners and colors. */
export function RadialSection({ item, patch }: { item: DesignItem; patch: Patch }) {
  const spec: RadialSpec = item.radial ?? { count: 8, inner: 0 };
  const outer = Math.min(item.w, item.h) / 2;
  const set = (p: Partial<RadialSpec>, key: string) => patch({ radial: { ...spec, ...p } }, `radial:${item.id}:${key}`);
  const setOuter = (r: number) => {
    const cx = item.x + item.w / 2, cy = item.y + item.h / 2;
    patch({ x: cx - r, y: cy - r, w: r * 2, h: r * 2, ...(spec.inner > r ? { radial: { ...spec, inner: r } } : {}) }, `radial:${item.id}:outer`);
  };
  const circles = spec.shape === "circle";
  const hasStroke = !!item.stroke && item.stroke !== "none";
  return (
    <>
      <Section title="RADIAL PATTERN">
        <div className="segmented" role="group" aria-label="Segment shape">
          <button className={!circles ? "active" : ""} aria-pressed={!circles} onClick={() => set({ shape: "wedge" }, "shape")}>Wedges</button>
          <button className={circles ? "active" : ""} aria-pressed={circles} onClick={() => set({ shape: "circle" }, "shape")}>Circles</button>
        </div>
        <Pair label="Repeats"><NumberField value={spec.count} min={1} max={360} step={1} places={0} onChange={(n) => set({ count: Math.max(1, Math.round(n)) }, "count")} /></Pair>
        <Pair label="Outer radius"><NumberField value={outer} min={0.1} max={20} step={0.05} unit="in" onChange={setOuter} /></Pair>
        <Pair label="Inner radius"><NumberField value={spec.inner} min={0} max={Math.max(0, outer - 0.02)} step={0.05} unit="in" onChange={(n) => set({ inner: Math.max(0, Math.min(n, outer)) }, "inner")} /></Pair>
        <Pair label="Spacing"><NumberField value={spec.gap ?? 0} min={0} max={2} step={0.01} unit="in" onChange={(n) => set({ gap: Math.max(0, n) }, "gap")} /></Pair>
        {!circles && <Pair label="Corner rounding"><NumberField value={spec.corner ?? 0} min={0} max={2} step={0.01} unit="in" onChange={(n) => set({ corner: Math.max(0, n) }, "corner")} /></Pair>}
        <Pair label="Start angle"><NumberField value={spec.start ?? 0} min={-360} max={360} step={1} unit="°" places={1} onChange={(n) => set({ start: n }, "start")} /></Pair>
        <Pair label="Sweep"><NumberField value={spec.sweep ?? 360} min={1} max={360} step={5} unit="°" places={1} onChange={(n) => set({ sweep: Math.max(1, Math.min(360, n)) }, "sweep")} /></Pair>
        <p className="hint">Angles go clockwise from the top. A sweep under 360° makes a fan or an arc.</p>
      </Section>
      <Section title="COLORS & OUTLINE">
        <Pair label="Fill" prop="fill"><ColorChip value={item.fill === "none" ? undefined : item.fill} fallback="#e9eee9" label="Fill" onChange={(c) => patch({ fill: c })} onClear={() => patch({ fill: "none" })} /></Pair>
        <Pair label="Every other fill"><ColorChip value={spec.fill2} fallback="#cbd5cc" label="Every other fill" onChange={(c) => set({ fill2: c }, "fill2")} onClear={() => set({ fill2: undefined }, "fill2")} /></Pair>
        <Pair label="Outline" prop="stroke"><ColorChip value={hasStroke ? item.stroke : undefined} fallback="#34443d" label="Outline" onChange={(c) => patch({ stroke: c })} onClear={() => patch({ stroke: "none" })} /></Pair>
        {hasStroke && <Pair label="Thickness" prop="strokeWidth"><NumberField value={item.strokeWidth ?? 1} min={0.25} max={24} step={0.25} unit="pt" onChange={(n) => patch({ strokeWidth: n })} /></Pair>}
        {hasStroke && (
          <div className="segmented" role="group" aria-label="Outline style">
            {(["solid", "dashed", "dotted"] as const).map((s) => <button key={s} className={(item.strokeStyle ?? "solid") === s ? "active" : ""} aria-pressed={(item.strokeStyle ?? "solid") === s} onClick={() => patch({ strokeStyle: s })}>{s[0].toUpperCase() + s.slice(1)}</button>)}
          </div>
        )}
      </Section>
    </>
  );
}
