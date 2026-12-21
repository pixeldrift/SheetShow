import { Undo2 } from "lucide-react";
import type { DesignItem } from "../../types";
import type { RepeaterSpec } from "../../lib/repeater";
import { ColorChip } from "../ItemStyleSections";
import { NumberField, Pair, Section } from "../Fields";

type Patch = (patch: Partial<DesignItem>, key?: string) => void;

/** The inspector for a repeater: radial or linear, how many or how far apart, the diameters, corners and colors. */
export function RepeaterSection({ item, patch, onUnpack }: { item: DesignItem; patch: Patch; onUnpack?: () => void }) {
  const spec: RepeaterSpec = item.repeater ?? { count: 8, inner: 0 };
  const linear = spec.mode === "linear";
  const objects = spec.shape === "objects";
  const circles = spec.shape === "circle";
  const place = spec.place ?? "even";
  const outer = Math.min(item.w, item.h) / 2;
  const set = (p: Partial<RepeaterSpec>, key: string) => patch({ repeater: { ...spec, ...p } }, `repeater:${item.id}:${key}`);
  const setOuter = (r: number) => {
    const cx = item.x + item.w / 2, cy = item.y + item.h / 2;
    patch({ x: cx - r, y: cy - r, w: r * 2, h: r * 2, ...(spec.inner > r ? { repeater: { ...spec, inner: r } } : {}) }, `repeater:${item.id}:outer`);
  };
  const hasStroke = !!item.stroke && item.stroke !== "none";
  const seg = (label: string, options: [string, string][], value: string, onPick: (v: string) => void) => (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} className={value === v ? "active" : ""} aria-pressed={value === v} onClick={() => onPick(v)}>{text}</button>)}
    </div>
  );
  return (
    <>
      <Section title="REPEATER">
        {seg("Repeat around a circle or along a line", [["radial", "Around a circle"], ["linear", "Along a line"]], linear ? "linear" : "radial", (v) => {
          if (v === (linear ? "linear" : "radial")) return;
          // A line is a wide, short box; a circle is a square one. Keep the center where it is.
          const cx = item.x + item.w / 2, cy = item.y + item.h / 2;
          const w = v === "linear" ? Math.max(item.w, 3) : Math.min(item.w, item.h) , h = v === "linear" ? Math.max(0.5, Math.min(item.h, 1)) : w;
          patch({ x: cx - w / 2, y: cy - h / 2, w, h, repeater: { ...spec, mode: v as "radial" | "linear" } }, `repeater:${item.id}:mode`);
        })}
        {seg("What is repeated", [["wedge", linear ? "Boxes" : "Wedges"], ["circle", "Circles"], ...(spec.source?.length ? [["objects", "Your objects"] as [string, string]] : [])], spec.shape ?? "wedge", (v) => set({ shape: v as RepeaterSpec["shape"] }, "shape"))}
        {linear && seg("How copies are spaced", [["even", "Even"], ["gap", "Fixed gap"], ["fill", "Fill"]], place, (v) => set({ place: v as RepeaterSpec["place"] }, "place"))}
        {!(linear && place === "fill") && <Pair label="Repeats"><NumberField value={spec.count} min={1} max={500} step={1} places={0} onChange={(n) => set({ count: Math.max(1, Math.round(n)) }, "count")} /></Pair>}
        {!linear && (
          <>
            <Pair label="Outer diameter"><NumberField value={outer * 2} min={0.2} max={40} step={0.1} unit="in" onChange={(n) => setOuter(n / 2)} /></Pair>
            <Pair label="Inner diameter"><NumberField value={spec.inner * 2} min={0} max={Math.max(0, outer * 2 - 0.04)} step={0.1} unit="in" onChange={(n) => set({ inner: Math.max(0, Math.min(n / 2, outer)) }, "inner")} /></Pair>
          </>
        )}
        {linear && <Pair label="Length"><NumberField value={item.w} min={0.1} max={40} step={0.05} unit="in" onChange={(n) => patch({ w: n }, `repeater:${item.id}:length`)} /></Pair>}
        {linear && !objects && <Pair label="Size"><NumberField value={item.h} min={0.05} max={20} step={0.05} unit="in" onChange={(n) => patch({ h: n }, `repeater:${item.id}:size`)} /></Pair>}
        {(!linear || place !== "even") && <Pair label="Spacing"><NumberField value={spec.gap ?? 0} min={0} max={40} step={0.01} unit="in" onChange={(n) => set({ gap: Math.max(0, n) }, "gap")} /></Pair>}
        {!objects && !circles && <Pair label="Corner rounding"><NumberField value={spec.corner ?? 0} min={0} max={2} step={0.01} unit="in" onChange={(n) => set({ corner: Math.max(0, n) }, "corner")} /></Pair>}
        {!linear && <Pair label="Start angle"><NumberField value={spec.start ?? 0} min={-360} max={360} step={1} unit="°" places={1} onChange={(n) => set({ start: n }, "start")} /></Pair>}
        {!linear && <Pair label="Sweep"><NumberField value={spec.sweep ?? 360} min={1} max={360} step={5} unit="°" places={1} onChange={(n) => set({ sweep: Math.max(1, Math.min(360, n)) }, "sweep")} /></Pair>}
        {!linear && objects && (
          <label className="check"><input type="checkbox" checked={spec.turn !== false} onChange={(e) => set({ turn: e.target.checked }, "turn")} /> Turn each copy to face outward</label>
        )}
        <p className="hint">{linear ? "Turn the repeater to run the line at any angle. Even spreads the copies from end to end; Fixed gap spaces them from the start; Fill adds as many as fit." : "Angles go clockwise from the top. A sweep under 360° makes a fan or an arc."}</p>
        {objects && onUnpack && <button className="button wide" onClick={onUnpack}><Undo2 size={14} /> Unpack into separate objects</button>}
      </Section>
      {!objects && (
        <Section title="COLORS & OUTLINE">
          <Pair label="Fill" prop="fill"><ColorChip value={item.fill === "none" ? undefined : item.fill} fallback="#e9eee9" label="Fill" onChange={(c) => patch({ fill: c })} onClear={() => patch({ fill: "none" })} /></Pair>
          <Pair label="Every other fill"><ColorChip value={spec.fill2} fallback="#cbd5cc" label="Every other fill" onChange={(c) => set({ fill2: c }, "fill2")} onClear={() => set({ fill2: undefined }, "fill2")} /></Pair>
          <Pair label="Outline" prop="stroke"><ColorChip value={hasStroke ? item.stroke : undefined} fallback="#34443d" label="Outline" onChange={(c) => patch({ stroke: c })} onClear={() => patch({ stroke: "none" })} /></Pair>
          {hasStroke && <Pair label="Thickness" prop="strokeWidth"><NumberField value={item.strokeWidth ?? 1} min={0.25} max={24} step={0.25} unit="pt" onChange={(n) => patch({ strokeWidth: n })} /></Pair>}
          {hasStroke && seg("Outline style", (["solid", "dashed", "dotted"] as const).map((s) => [s, s[0].toUpperCase() + s.slice(1)] as [string, string]), item.strokeStyle ?? "solid", (v) => patch({ strokeStyle: v as DesignItem["strokeStyle"] }))}
        </Section>
      )}
    </>
  );
}
