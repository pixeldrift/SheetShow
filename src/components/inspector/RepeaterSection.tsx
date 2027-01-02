import { Layers, Pencil, Undo2 } from "lucide-react";
import type { DesignItem } from "../../types";
import { resizeSource, shapeSource, sourceSize, type RepeaterSpec } from "../../lib/repeater";
import { uid } from "../../lib/data";
import { SizePair } from "../SizePair";
import { useState } from "react";
import { ColorChip } from "../ItemStyleSections";
import { NumberField, Pair, Section } from "../Fields";
import { DESIGN } from "../../lib/designColors";

type Patch = (patch: Partial<DesignItem>, key?: string) => void;

/** The inspector for a repeater: radial or linear, how many or how far apart, the diameters, corners and colors. */
export function RepeaterSection({ item, patch, onRelease, onCopiesToLayers, onEdit }: { item: DesignItem; patch: Patch; onRelease?: () => void; onCopiesToLayers?: () => void; /** Step inside to edit what is repeated. */ onEdit?: () => void }) {
  const spec: RepeaterSpec = item.repeater ?? { count: 8, inner: 0 };
  const linear = spec.mode === "linear";
  const objects = spec.shape === "objects";
  const circles = spec.shape === "circle";
  const place = spec.place ?? "even";
  const [lockCopy, setLockCopy] = useState(true);
  // A box or circle is just one shape in a repeater of your own objects; the shortcuts below make that shape for you.
  const single = objects && spec.source?.length === 1 && spec.source[0].type === "rect" ? spec.source[0] : undefined;
  const roundShape = !!single && (single.radius ?? 0) >= 50 && (single.radiusUnit ?? "pct") === "pct";
  const kind: string = objects ? (single ? (roundShape ? "circle" : "box") : "objects") : circles ? "circle" : linear ? "box" : "wedge";
  const copySize = sourceSize(spec.source);
  const pickShape = (v: string) => {
    if (v === kind && (objects || v === "wedge")) return; // a built-in box or circle converts to a real shape when picked again
    if (v === "box" || v === "circle") {
      const d = linear ? Math.max(0.1, Math.round(item.h * 100) / 100) : Math.max(0.1, Math.round(Math.min(item.w, item.h) * 15) / 100);
      const made = shapeSource(v, d, d, uid());
      made[0] = { ...made[0], fill: item.fill && item.fill !== "none" ? item.fill : DESIGN.fill, stroke: item.stroke ?? "none", ...(item.strokeWidth ? { strokeWidth: item.strokeWidth } : null) };
      set({ shape: "objects", source: made }, "shape");
    } else set({ shape: v as RepeaterSpec["shape"] }, "shape");
  };
  const setCopySize = (w: number, h: number) => set({ source: resizeSource(spec.source ?? [], w, h) }, "copysize");
  const setSingle = (p: Partial<DesignItem>) => single && set({ source: [{ ...single, ...p }] }, "shapestyle");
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
        {seg("Repeat around a circle or along a line", [["linear", "In a line"], ["radial", "Around a circle"]], linear ? "linear" : "radial", (v) => {
          if (v === (linear ? "linear" : "radial")) return;
          // A line is a wide, short box; a circle is a square one. Keep the center where it is.
          const cx = item.x + item.w / 2, cy = item.y + item.h / 2;
          const w = v === "linear" ? Math.max(item.w, 3) : Math.min(item.w, item.h) , h = v === "linear" ? Math.max(0.5, Math.min(item.h, 1)) : w;
          // A built-in box or circle becomes a real shape of that kind, so a line has the same size and grid controls as your own objects.
          const shape = v === "linear" && !objects && kind !== "wedge" ? (() => { const d = Math.max(0.1, Math.round(h * 100) / 100); const made = shapeSource(circles ? "circle" : "box", d, d, uid()); made[0] = { ...made[0], fill: item.fill && item.fill !== "none" ? item.fill : DESIGN.fill, stroke: item.stroke ?? "none", ...(item.strokeWidth ? { strokeWidth: item.strokeWidth } : null) }; return { shape: "objects" as const, source: made }; })() : {};
          patch({ x: cx - w / 2, y: cy - h / 2, w, h, repeater: { ...spec, ...shape, mode: v as "radial" | "linear" } }, `repeater:${item.id}:mode`);
        })}
        {seg("What is repeated", [["box", "Box"], ["circle", "Circle"], ...(!linear ? [["wedge", "Wedges"] as [string, string]] : []), ...(spec.source?.length && !single ? [["objects", "Your objects"] as [string, string]] : [])], kind, pickShape)}
        {linear && seg("How copies are spaced", [["even", "Even"], ["gap", "Fixed gap"], ["fill", "Fill"]], place, (v) => set({ place: v as RepeaterSpec["place"] }, "place"))}
        {!(linear && place === "fill") && <Pair label={linear && objects ? "Copies across" : "Repeats"}><NumberField value={spec.count} min={1} max={500} step={1} places={0} onChange={(n) => set({ count: Math.max(1, Math.round(n)) }, "count")} /></Pair>}
        {!linear && (
          <>
            <Pair label="Outer diameter"><NumberField value={outer * 2} min={0.2} max={40} step={0.1} unit="in" onChange={(n) => setOuter(n / 2)} /></Pair>
            <Pair label="Inner diameter"><NumberField value={spec.inner * 2} min={0} max={Math.max(0, outer * 2 - 0.04)} step={0.1} unit="in" onChange={(n) => set({ inner: Math.max(0, Math.min(n / 2, outer)) }, "inner")} /></Pair>
          </>
        )}
        {linear && objects && <Pair label="Copies down"><NumberField value={spec.rows ?? 1} min={1} max={100} step={1} places={0} onChange={(n) => set({ rows: Math.max(1, Math.round(n)) }, "rows")} /></Pair>}
        {linear && objects && (spec.rows ?? 1) > 1 ? <Pair label="Row spacing"><NumberField value={spec.rowGap ?? spec.gap ?? 0} min={0} max={40} step={0.01} unit="in" onChange={(n) => set({ rowGap: Math.max(0, n) }, "rowgap")} /></Pair> : null}
        {linear && <Pair label={objects ? "Width" : "Length"}><NumberField value={item.w} min={0.1} max={40} step={0.05} unit="in" onChange={(n) => patch({ w: n }, `repeater:${item.id}:length`)} /></Pair>}
        {objects && (
          <>
            <SizePair widthLabel={single ? "Shape width" : "Copy width"} heightLabel={single ? "Shape height" : "Copy height"} width={copySize.w} height={copySize.h} min={0.05} unit="in" locked={lockCopy} onLock={setLockCopy}
              onChange={({ width, height }) => setCopySize(width ?? copySize.w, height ?? copySize.h)} />
            {single && <Pair label="Fill"><ColorChip value={single.fill === "none" ? undefined : single.fill} fallback={DESIGN.fill} label="Shape fill" onChange={(c) => setSingle({ fill: c })} onClear={() => setSingle({ fill: "none" })} /></Pair>}
            {single && !roundShape && <Pair label="Corner rounding"><NumberField value={single.radiusUnit === "in" ? single.radius ?? 0 : 0} min={0} max={Math.min(copySize.w, copySize.h) / 2} step={0.01} places={3} unit="in" onChange={(n) => setSingle({ radius: n, radiusUnit: "in", radii: undefined })} /></Pair>}
          </>
        )}
        {linear && !objects && <Pair label="Size"><NumberField value={item.h} min={0.05} max={20} step={0.05} unit="in" onChange={(n) => patch({ h: n }, `repeater:${item.id}:size`)} /></Pair>}
        {(!linear || place !== "even") && <Pair label={linear && objects ? "Column spacing" : "Spacing"}><NumberField value={spec.gap ?? 0} min={0} max={40} step={0.01} unit="in" onChange={(n) => set({ gap: Math.max(0, n) }, "gap")} /></Pair>}
        {!objects && !circles && <Pair label="Corner rounding"><NumberField value={spec.corner ?? 0} min={0} max={2} step={0.01} unit="in" onChange={(n) => set({ corner: Math.max(0, n) }, "corner")} /></Pair>}
        {!linear && <Pair label="Start angle"><NumberField value={spec.start ?? 0} min={-360} max={360} step={1} unit="°" places={1} onChange={(n) => set({ start: n }, "start")} /></Pair>}
        {!linear && <Pair label="Sweep"><NumberField value={spec.sweep ?? 360} min={1} max={360} step={5} unit="°" places={1} onChange={(n) => set({ sweep: Math.max(1, Math.min(360, n)) }, "sweep")} /></Pair>}
        {!linear && objects && (
          <label className="check"><input type="checkbox" checked={spec.turn !== false} onChange={(e) => set({ turn: e.target.checked }, "turn")} /> Turn each copy to face outward</label>
        )}
        <p className="hint">{objects ? "Double-click the repeater to edit what it repeats right on the canvas: the other copies fade and follow. " : ""}{linear ? "Turn the repeater to run the line at any angle; set Copies down above 1 for a grid (the box height sets how far down it spreads). Even spreads the copies from end to end; Fixed gap spaces them from the start; Fill adds as many as fit." : "Angles go clockwise from the top. A sweep under 360° makes a fan or an arc."}</p>
        {objects && onEdit && <button className="button wide" onClick={onEdit}><Pencil size={14} /> Edit the shapes inside</button>}
        {objects && onRelease && onCopiesToLayers && (
          <div className="icon-row spaced-block">
            <button className="wide-icon" onClick={onRelease} title="Stop repeating and go back to your original shapes (a group when there are several)"><Undo2 size={15} /> Release</button>
            <button className="wide-icon" onClick={onCopiesToLayers} title="Turn every copy into real objects in the Layers list. With several shapes, each copy is its own group"><Layers size={15} /> Copies to layers</button>
          </div>
        )}
      </Section>
      {!objects && (
        <Section title="COLORS & OUTLINE">
          <Pair label="Fill" prop="fill"><ColorChip value={item.fill === "none" ? undefined : item.fill} fallback={DESIGN.fill} label="Fill" onChange={(c) => patch({ fill: c })} onClear={() => patch({ fill: "none" })} /></Pair>
          <Pair label="Every other fill"><ColorChip value={spec.fill2} fallback={DESIGN.stroke} label="Every other fill" onChange={(c) => set({ fill2: c }, "fill2")} onClear={() => set({ fill2: undefined }, "fill2")} /></Pair>
          <Pair label="Outline" prop="stroke"><ColorChip value={hasStroke ? item.stroke : undefined} fallback={DESIGN.ink} label="Outline" onChange={(c) => patch({ stroke: c })} onClear={() => patch({ stroke: "none" })} /></Pair>
          {hasStroke && <Pair label="Thickness" prop="strokeWidth"><NumberField value={item.strokeWidth ?? 1} min={0.25} max={24} step={0.25} unit="pt" onChange={(n) => patch({ strokeWidth: n })} /></Pair>}
          {hasStroke && seg("Outline style", (["solid", "dashed", "dotted"] as const).map((s) => [s, s[0].toUpperCase() + s.slice(1)] as [string, string]), item.strokeStyle ?? "solid", (v) => patch({ strokeStyle: v as DesignItem["strokeStyle"] }))}
        </Section>
      )}
    </>
  );
}
