import { useMemo, useState } from "react";
import { ChevronRight, Circle, Star, Triangle, X } from "lucide-react";
import { clampPoly, describePoly, MAX_POINTS, MIN_POINTS, STAR, TRIANGLE, withShape } from "../lib/polystar";
import type { DesignItem, ImageFx, RecordRow, Shadow } from "../types";
import { hasImageFx } from "./ImageFxFilter";
import type { ImageLibrary } from "../hooks/useImageLibrary";
import { TRANSFORM_NAMES, defaultImageSource, needsReview, patternFields } from "../lib/images";
import { prettyField } from "../lib/data";
import { convertRadius, paddingsOf } from "../lib/shape";
import { drawnSize, reframe, usePictureSizes, visibleCrop } from "../lib/crop";
import { MixedDot, MixedField, NumberField, Pair, Section, useMixed } from "./Fields";
import { DESIGN } from "../lib/designColors";

type Patch = (patch: Partial<DesignItem>, key?: string) => void;

export type ImageTools = {
  library: ImageLibrary;
  columns: string[];
  /** The record currently being previewed. */
  record: RecordRow;
  records: RecordRow[];
  onChoose: (itemId: string, target: "asset" | "fallback") => void;
  onReview: (itemId: string) => void;
  /** Web addresses this picture would load that aren't saved in the library yet. */
  webCount: (item: DesignItem) => number;
  onCacheWeb: (itemId: string) => void;
  /** Opens the step-by-step setup for a QR code or barcode. */
  onCodeSetup?: (itemId: string) => void;
  onCheckWeb: (itemId: string) => void;
};

/** Where a picture comes from: one library image, or a rule that finds each record's own image. */
export function PictureSection({ item, patch, tools }: { item: DesignItem; patch: Patch; tools: ImageTools }) {
  const { library, columns, record } = tools;
  const source = item.imageSource;
  const asset = library.resolver.assetById(item.assetId);
  const match = source ? library.resolver.resolve(item, record) : null;
  const webCount = useMemo(() => (source ? tools.webCount(item) : 0), [source, item, tools.records, library.resolver]); // eslint-disable-line react-hooks/exhaustive-deps
  // "Needs attention" count across all included records (cached by the resolver, so this is cheap after the first pass).
  const attention = useMemo(() => (source ? tools.records.filter((r) => needsReview(library.resolver.resolve(item, r))).length : 0), [source, item, tools.records, library.resolver]); // eslint-disable-line react-hooks/exhaustive-deps

  const useData = () => patch({ imageSource: defaultImageSource(columns) });
  const insertField = (field: string) => source?.mode === "pattern" && patch({ imageSource: { mode: "pattern", pattern: source.pattern + `{{${field}}}` } });

  return (
    <Section title="PICTURE">
      <div className="segmented" role="tablist">
        <button role="tab" aria-selected={!source} className={!source ? "active" : ""} onClick={() => patch({ imageSource: undefined })}>One picture</button>
        <button role="tab" aria-selected={!!source} className={source ? "active" : ""} onClick={() => !source && useData()}>From data</button>
      </div>

      {!source && (
        <div className="picture-row">
          <div className="picture-thumb">{item.src || asset ? <img src={item.src ?? library.urlFor(asset!.id)} alt="" /> : null}</div>
          <div className="picture-meta"><strong>{asset?.name ?? (item.src ? item.assetName ?? "Embedded picture" : "No picture")}</strong>
            <button className="link-button" onClick={() => tools.onChoose(item.id, "asset")}>{asset || item.src ? "Replace…" : "Choose…"}</button></div>
        </div>
      )}

      {source && (
        <>
          <Pair label="Find the picture using">
            <select className="select" value={source.mode} onChange={(e) => patch({ imageSource: e.target.value === "column" ? { mode: "column", column: columns.find((c) => /^(image|photo|picture|pic|img|file|filename)/i.test(c)) ?? columns[0] ?? "" } : { mode: "pattern", pattern: `{{${columns[0] ?? "name"}}}` } })}>
              <option value="pattern">A filename pattern</option><option value="column">A column with the filename or URL</option>
            </select>
          </Pair>
          {source.mode === "column" ? (
            <div className="spaced-block"><Pair label="Column"><select className="select" value={source.column} onChange={(e) => patch({ imageSource: { mode: "column", column: e.target.value } })}>{columns.map((c) => <option key={c} value={c}>{prettyField(c)}</option>)}</select></Pair></div>
          ) : (
            <div className="spaced-block">
              <Pair label="Pattern">
                <input className="property-input mono" value={source.pattern} spellCheck={false} onChange={(e) => patch({ imageSource: { mode: "pattern", pattern: e.target.value } }, `pattern:${item.id}`)} placeholder="{{band}}.jpg" />
              </Pair>
              <div className="chip-row">
                {columns.slice(0, 12).map((c) => <button key={c} className="field-chip" onClick={() => insertField(c)} title={`Insert {{${c}}}`}>+ {prettyField(c)}</button>)}
              </div>
              <p className="hint">Put fields in double braces. Add transforms with a bar: <code>{"{{name|lower}}"}</code>, <code>{"{{species|slug}}"}</code>. Separate fallbacks with <code>||</code>. A web address works too: <code>https://example.com/{"{{band}}"}.jpg</code>. Transforms: {TRANSFORM_NAMES.join(", ")}.</p>
              {patternFields(source.pattern).some((f) => !columns.includes(f)) && <p className="hint warn">Unknown field: {patternFields(source.pattern).filter((f) => !columns.includes(f)).join(", ")}</p>}
            </div>
          )}

          {match && (
            <div className={`match-preview ${match.kind === "none" ? "bad" : match.kind === "fuzzy" ? "warn" : "ok"}`}>
              <div className="picture-thumb small">{(match.url ?? library.urlFor(match.asset?.id)) ? <img src={match.url ?? library.urlFor(match.asset?.id)} alt="" /> : null}</div>
              <div><strong>{match.kind === "none" ? "No match for this record" : match.kind === "fuzzy" ? "Best guess" : match.kind === "web" ? "Web picture" : "Found"}</strong>
                <small>{match.candidate || "nothing to look up"}{match.asset ? ` → ${match.asset.path}` : ""}</small></div>
            </div>
          )}
          <button className="button wide" onClick={() => tools.onReview(item.id)}>Review matches{attention ? ` (${attention} need attention)` : ""}…</button>
          {webCount > 0 && (
            <div className="web-block">
              <p className="hint first"><strong>{webCount}</strong> picture{webCount === 1 ? "" : "s"} load{webCount === 1 ? "s" : ""} from the web. Printing checks that they all load first.</p>
              <div className="icon-row">
                <button className="wide-icon" onClick={() => tools.onCheckWeb(item.id)}>Check links</button>
                <button className="wide-icon" onClick={() => tools.onCacheWeb(item.id)} title="Download them into the library so the project works offline">Save to library</button>
              </div>
            </div>
          )}

          <div className="picture-row spaced-block">
            <div className="picture-thumb small">{item.fallbackAssetId ? <img src={library.urlFor(item.fallbackAssetId)} alt="" /> : null}</div>
            <div className="picture-meta"><strong>Placeholder</strong><span><button className="link-button" onClick={() => tools.onChoose(item.id, "fallback")}>{item.fallbackAssetId ? "Change…" : "Choose…"}</button>{item.fallbackAssetId && <button className="link-button" onClick={() => patch({ fallbackAssetId: undefined })}>Remove</button>}</span></div>
          </div>
        </>
      )}

      <div className="spaced-block"><Pair label="Scale to box">
        <select className="select" value={item.imageFit ?? "cover"} onChange={(e) => patch({ imageFit: e.target.value as DesignItem["imageFit"] })}>
          <option value="cover">Fill box (crop edges)</option><option value="contain">Fit inside box (no crop)</option><option value="stretch">Stretch to box (distorts)</option>
        </select>
      </Pair></div>
    </Section>
  );
}

/** Trim a picture's edges and see how much of it is in use. The numbers are the share of the picture hidden on each side; the picture stays the same size on the page. */
export function CropSection({ item, patch, active, onToggle }: { item: DesignItem; patch: Patch; active: boolean; onToggle: () => void }) {
  usePictureSizes(); // re-reads once the picture's size is known
  const size = drawnSize(item.id);
  const fit = item.imageFit ?? "cover";
  const ready = !!size && fit === "cover";
  const vis = visibleCrop(item.crop, size, item.w, item.h, fit);
  const pct = (v: number) => Math.round(v * 1000) / 10;
  const setTrim = (side: "l" | "t" | "r" | "b", value: number) => {
    if (!size) return;
    const kx = item.w / (size.w * (1 - vis.l - vis.r)), ky = item.h / (size.h * (1 - vis.t - vis.b));
    const want = Math.min(97, Math.max(0, value)) / 100;
    const d = { l: 0, t: 0, r: 0, b: 0 };
    if (side === "l" || side === "r") d[side] = (want - vis[side]) * size.w * kx; else d[side] = (want - vis[side]) * size.h * ky;
    const next = reframe(item, size, vis, d);
    if (next) patch({ x: next.x, y: next.y, w: next.w, h: next.h, crop: next.crop }, `crop:${item.id}`);
  };
  return (
    <Section title="CROP">
      <button className={active ? "button wide first button-primary" : "button wide first"} disabled={!ready} onClick={onToggle}>
        {active ? "Done cropping" : "Crop on the canvas"}
      </button>
      <p className="hint">
        {!size ? "Waiting for the picture to load…" : fit !== "cover" ? <>Set <strong>Scale to box</strong> to “Fill box” to crop this picture.</>
          : active ? "Drag the frame's edges to trim; drag the picture to slide it. The faded part is the rest of the picture."
          : "Trim each edge by a percentage of the picture, or crop on the canvas."}
      </p>
      <div className="two-col spaced">
        <Pair label="Left"><NumberField value={pct(vis.l)} min={0} max={97} step={1} places={1} unit="%" onChange={(n) => setTrim("l", n)} /></Pair>
        <Pair label="Right"><NumberField value={pct(vis.r)} min={0} max={97} step={1} places={1} unit="%" onChange={(n) => setTrim("r", n)} /></Pair>
        <Pair label="Top"><NumberField value={pct(vis.t)} min={0} max={97} step={1} places={1} unit="%" onChange={(n) => setTrim("t", n)} /></Pair>
        <Pair label="Bottom"><NumberField value={pct(vis.b)} min={0} max={97} step={1} places={1} unit="%" onChange={(n) => setTrim("b", n)} /></Pair>
      </div>
      {item.crop && <button className="button wide" onClick={() => patch({ crop: undefined })}>Reset crop</button>}
    </Section>
  );
}

/** A line: color, thickness, style, and what it starts and ends with. Its two ends are moved on the canvas or by the numbers under Position. */
export function LineSection({ item, patch }: { item: DesignItem; patch: Patch }) {
  const caps = [["none", "None"], ["arrow", "Arrow"], ["dot", "Dot"]] as const;
  const color = item.stroke && item.stroke !== "none" ? item.stroke : DESIGN.ink;
  return (
    <Section title="LINE">
      <div className="style-row two">
        <Pair label="Color" prop="stroke"><ColorChip value={color} fallback={DESIGN.ink} label="Line color" onChange={(c) => patch({ stroke: c })} /></Pair>
        <Pair label="Thickness" prop="strokeWidth"><NumberField value={item.strokeWidth ?? 1.5} min={0.25} max={40} step={0.25} places={2} unit="pt" onChange={(n) => patch({ strokeWidth: n })} /></Pair>
      </div>
      <div className="spaced-block">
        <Pair label="Style" prop="strokeStyle">
          <div className="seg-mini line-style" role="group" aria-label="Line style">
            {([["solid", "Solid"], ["dashed", "Dashed"], ["dotted", "Dotted"]] as const).map(([value, name]) => (
              <button key={value} className={(item.strokeStyle ?? "solid") === value ? "active" : ""} aria-pressed={(item.strokeStyle ?? "solid") === value} onClick={() => patch({ strokeStyle: value === "solid" ? undefined : value })}>
                <svg width="26" height="8" viewBox="0 0 26 8" aria-hidden><line x1="1" y1="4" x2="25" y2="4" stroke="currentColor" strokeWidth="2" strokeLinecap={value === "dotted" ? "round" : "butt"} strokeDasharray={value === "dashed" ? "6 4" : value === "dotted" ? "0 4.5" : undefined} /></svg>
                <span className="sr-only">{name}</span>
              </button>
            ))}
          </div>
        </Pair>
      </div>
      <div className="two-col spaced">
        <Pair label="Start" prop="capStart">
          <select className="select" aria-label="Start of the line" value={item.capStart ?? "none"} onChange={(e) => patch({ capStart: e.target.value === "none" ? undefined : (e.target.value as "arrow" | "dot") })}>{caps.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
        </Pair>
        <Pair label="End" prop="capEnd">
          <select className="select" aria-label="End of the line" value={item.capEnd ?? "none"} onChange={(e) => patch({ capEnd: e.target.value === "none" ? undefined : (e.target.value as "arrow" | "dot") })}>{caps.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
        </Pair>
      </div>
    </Section>
  );
}

/** A small on/off switch; `on` is the persistent state, nothing lingers after a tap. */
export function Switch({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className="switch" onClick={() => onChange(!on)}><span /></button>;
}

/** A color swatch that can optionally be cleared (shown as a slashed swatch when empty). */
export function ColorChip({ value, fallback, label, onChange, onClear }: { value?: string; fallback: string; label: string; onChange: (c: string) => void; onClear?: () => void }) {
  return (
    <span className={`color-chip${value ? "" : " empty"}`}>
      <input type="color" aria-label={label} value={value ?? fallback} onChange={(e) => onChange(e.target.value)} />
      {value && onClear && <button type="button" className="chip-clear" title={`Remove ${label.toLowerCase()}`} aria-label={`Remove ${label.toLowerCase()}`} onClick={onClear}><X size={9} /></button>}
    </span>
  );
}

const CORNER_NAMES = ["Top left", "Top right", "Bottom left", "Bottom right"];

/** Background, border, padding and rounding: shared by shapes, pictures and text boxes. */
export function ShapeStyleSection({ item, patch }: { item: DesignItem; patch: Patch }) {
  const [corners, setCorners] = useState(!!item.radii);
  const [pads, setPads] = useState(!!item.paddings);
  const hasStroke = !!item.stroke && item.stroke !== "none";
  // Print work is in inches, so a shape with no rounding yet starts in inches; older shapes keep their percent.
  const unit = item.radiusUnit ?? ((item.radius ?? 0) > 0 || item.radii ? "pct" : "in");
  const sidePx = Math.min(item.w, item.h) * 96;
  // With several objects of different sizes selected there is no single size to limit by (each shape limits itself).
  const sized = Number.isFinite(sidePx);
  const max = unit === "pct" ? 50 : !sized ? undefined : unit === "in" ? Math.round((sidePx / 2 / 96) * 100) / 100 : Math.max(1, Math.floor(sidePx / 2));
  const radii = item.radii ?? ([item.radius ?? 0, item.radius ?? 0, item.radius ?? 0, item.radius ?? 0] as const);
  const mixed = !!item.radii && !item.radii.every((r) => r === item.radii![0]);
  const paddings = paddingsOf(item);
  const mixedPad = !!item.paddings && !item.paddings.every((v) => v === item.paddings![0]);
  const hasBackground = item.type === "rect" || item.type === "text";
  const label = item.type === "image" ? "BORDER & CORNERS" : item.type === "text" ? "BOX" : "APPEARANCE";
  const radiusStep = unit === "pct" ? 1 : unit === "in" ? 0.01 : 0.5;
  const setUnit = (next: "pct" | "px" | "in") => {
    if (next === unit) return;
    if (!sized || mixed || (item.radius === undefined && !item.radii)) { patch({ radiusUnit: next }); return; } // nothing single to convert
    patch({
      radiusUnit: next,
      radius: convertRadius(item.radius ?? 0, unit, next, sidePx),
      ...(item.radii ? { radii: item.radii.map((r) => convertRadius(r, unit, next, sidePx)) as [number, number, number, number] } : {}),
    });
  };
  // The four corners are listed top-left, top-right, bottom-left, bottom-right (reading order); radii are stored clockwise.
  const CORNER_INDEX = [0, 1, 3, 2];
  const setCorner = (index: number, value: number) => { const next = [...radii] as [number, number, number, number]; next[index] = value; patch({ radii: next, radiusUnit: unit }); };
  const setPad = (index: number, value: number) => { const next = [...paddings] as [number, number, number, number]; next[index] = value; patch({ paddings: next }); };
  const makeCircle = () => { const side = Math.min(item.w, item.h); patch({ radius: 50, radiusUnit: "pct", radii: undefined, w: side, h: side }); };
  const borderSize = hasStroke ? item.strokeWidth ?? (item.type === "rect" ? 0.75 : 1) : 0;

  return (
    <Section title={label}>
      {/* Background, border color and border size share one line. */}
      <div className={`style-row${hasBackground ? "" : " two"}`}>
        {hasBackground && (
          <Pair label="Background" prop="fill">
            <ColorChip value={item.type === "rect" ? (item.fill === "none" ? undefined : item.fill ?? DESIGN.fill) : item.fill} fallback={item.type === "text" ? DESIGN.white : DESIGN.fill} label="Background" onChange={(c) => patch({ fill: c })} onClear={() => patch({ fill: item.type === "text" ? undefined : "none" })} />
          </Pair>
        )}
        <Pair label="Border" prop="stroke">
          <ColorChip value={hasStroke ? item.stroke : undefined} fallback={DESIGN.stroke} label="Border" onChange={(c) => patch({ stroke: c, strokeWidth: item.strokeWidth ?? 1.5 })} onClear={() => patch({ stroke: "none" })} />
        </Pair>
        <Pair label="Border size" prop="strokeWidth">
          <NumberField value={borderSize} min={0} max={40} step={0.25} places={2} unit="pt" onChange={(n) => (n <= 0 ? patch({ stroke: "none" }) : patch({ strokeWidth: n, stroke: hasStroke ? item.stroke : DESIGN.stroke }))} />
        </Pair>
      </div>
      {hasStroke && (
        <div className="spaced-block">
          <Pair label="Border style" prop="strokeStyle">
            <div className="seg-mini line-style" role="group" aria-label="Border style">
              {([["solid", "Solid"], ["dashed", "Dashed"], ["dotted", "Dotted"]] as const).map(([value, name]) => (
                <button key={value} className={(item.strokeStyle ?? "solid") === value ? "active" : ""} aria-pressed={(item.strokeStyle ?? "solid") === value} onClick={() => patch({ strokeStyle: value === "solid" ? undefined : value })}>
                  <svg width="26" height="8" viewBox="0 0 26 8" aria-hidden><line x1="1" y1="4" x2="25" y2="4" stroke="currentColor" strokeWidth="2" strokeLinecap={value === "dotted" ? "round" : "butt"} strokeDasharray={value === "dashed" ? "6 4" : value === "dotted" ? "0 4.5" : undefined} /></svg>
                  <span className="sr-only">{name}</span>
                </button>
              ))}
            </div>
          </Pair>
        </div>
      )}

      {/* Padding (text boxes) and rounding: one number each, drag it to scrub or tap to type; the twirl reveals one box per side or corner. */}
      {/* Each twirl-down opens its boxes right under its own field. With either open, the two fields stack so that is unambiguous. */}
      {item.poly && (
        <div className="style-row two">
          <Pair label="Points" prop="poly"><NumberField value={item.poly.points} min={MIN_POINTS} max={MAX_POINTS} step={1} places={0} onChange={(n) => patch({ poly: clampPoly({ ...item.poly!, points: n }), name: item.name && !/^(\d+ (point star|sided polygon)|Triangle|Diamond)$/.test(item.name) ? item.name : describePoly(clampPoly({ ...item.poly!, points: n })) })} /></Pair>
          <Pair label="Inner size" prop="poly"><NumberField value={item.poly.inner} min={5} max={100} step={1} places={0} unit="%" onChange={(n) => patch({ poly: clampPoly({ ...item.poly!, inner: n }), name: item.name && !/^(\d+ (point star|sided polygon)|Triangle|Diamond)$/.test(item.name) ? item.name : describePoly(clampPoly({ ...item.poly!, inner: n })) })} /></Pair>
        </div>
      )}
      {item.poly && <Pair label="Rounding" prop="poly"><NumberField value={item.poly.round ?? 0} min={0} max={100} step={1} places={0} unit="%" onChange={(n) => patch({ poly: clampPoly({ ...item.poly!, round: n }) })} /></Pair>}
      {item.poly && <p className="hint">100% inner size is a plain polygon; pull it in to make a star. Rounding softens every corner.</p>}
      {!item.poly && (
      <div className={`pad-round-row${item.type === "text" ? "" : " one"}${pads || corners ? " stacked" : ""}`}>
        {item.type === "text" && (
          <div className="pad-round-cell">
          <Pair label="Padding (in)" prop={["padding", "paddings"]}>
            <div className="field-with-twirl">
              <NumberField value={mixedPad ? 0 : paddings[0]} min={0} max={2} step={0.01} places={2} onChange={(n) => patch({ padding: n, paddings: undefined })} />
              <button type="button" className="twirl-button" aria-expanded={pads} aria-label="Padding for each side" title="Padding for each side" onClick={() => setPads((o) => !o)}><ChevronRight size={13} style={{ transform: pads ? "rotate(90deg)" : undefined }} /></button>
            </div>
          </Pair>
            {pads && item.type === "text" && (
              <div className="corner-grid">
                {["Top", "Right", "Bottom", "Left"].map((name, index) => (
                  <Pair key={name} label={name}><NumberField value={paddings[index]} min={0} max={2} step={0.01} places={2} unit="in" onChange={(n) => setPad(index, n)} /></Pair>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="pad-round-cell">
        <Pair label="Rounding" prop={["radius", "radii"]}>
          <div className="field-with-twirl">
            <NumberField value={mixed ? 0 : radii[0]} min={0} max={max} step={radiusStep} places={unit === "in" ? 3 : 1} onChange={(n) => patch({ radius: n, radii: undefined, radiusUnit: unit })} />
            <span className="seg-mini" role="group" aria-label="Rounding unit">
              <button className={unit === "in" ? "active" : ""} aria-pressed={unit === "in"} onClick={() => setUnit("in")}>in</button>
              <button className={unit === "px" ? "active" : ""} aria-pressed={unit === "px"} onClick={() => setUnit("px")}>px</button>
              <button className={unit === "pct" ? "active" : ""} aria-pressed={unit === "pct"} onClick={() => setUnit("pct")}>%</button>
            </span>
            <button type="button" className="twirl-button" aria-expanded={corners} aria-label="Rounding for each corner" title="Rounding for each corner" onClick={() => setCorners((o) => !o)}><ChevronRight size={13} style={{ transform: corners ? "rotate(90deg)" : undefined }} /></button>
          </div>
        </Pair>
          {corners && (
            <div className="corner-grid">
              {CORNER_NAMES.map((name, i) => (
                <Pair key={name} label={name}><NumberField value={radii[CORNER_INDEX[i]]} min={0} max={max} step={radiusStep} places={unit === "in" ? 3 : 1} unit={unit === "pct" ? "%" : unit} onChange={(n) => setCorner(CORNER_INDEX[i], n)} /></Pair>
              ))}
            </div>
          )}
        </div>
      </div>
      )}
      {item.type !== "text" && (
        <div className="icon-row spaced-block">
          {item.poly ? (
            <>
              <button className="wide-icon" onClick={() => patch({ poly: withShape(item.poly, TRIANGLE), name: describePoly(TRIANGLE) })}><Triangle size={15} /> Triangle</button>
              <button className="wide-icon" onClick={() => patch({ poly: withShape(item.poly, STAR), name: describePoly(STAR) })}><Star size={15} /> Star</button>
              <button className="wide-icon" onClick={() => patch({ poly: undefined, name: undefined })}>Rectangle</button>
            </>
          ) : (
            <>
              <button className="wide-icon" onClick={makeCircle} title="Make it round: sets the shape square and the corners fully round"><Circle size={15} /> Circle</button>
              <button className="wide-icon" onClick={() => patch({ radius: 0, radii: undefined })}>Square corners</button>
              {item.type === "rect" && <button className="wide-icon" onClick={() => patch({ poly: STAR, radius: 0, radii: undefined, name: describePoly(STAR) })} title="Turn it into a star or polygon"><Star size={15} /> Star</button>}
            </>
          )}
        </div>
      )}
    </Section>
  );
}

/** A label, a slider and its percent, all on one row. */
function SliderRow({ label, value, onChange, prop }: { label: string; value: number; onChange: (n: number) => void; prop?: string }) {
  const mixed = useMixed(prop);
  return (
    <div className="slider-row">
      <span>{label}{prop && <MixedDot prop={prop} />}</span>
      <input type="range" min="0" max="100" step="1" value={value} aria-label={label} onChange={(ev) => onChange(Number(ev.target.value))} />
      <MixedField value={mixed}><NumberField value={value} min={0} max={100} step={1} places={0} unit="%" onChange={onChange} /></MixedField>
    </div>
  );
}

const SHADOW: Shadow = { x: 0, y: 2, blur: 5, color: DESIGN.black, opacity: 0.35 };

/** One effect: a twirl-down with its details, and a switch to turn it on. */
function Effect({ title, on, onToggle, children, prop }: { prop?: string; title: string; on: boolean; onToggle: (on: boolean) => void; children: React.ReactNode }) {
  const [open, setOpen] = useState(on);
  return (
    <div className="effect-block">
      <div className="switch-row">
        <button type="button" className="twirl effect-twirl" aria-expanded={open} onClick={() => setOpen((o) => !o)}><ChevronRight size={12} style={{ transform: open ? "rotate(90deg)" : undefined }} /> {title}{prop && <MixedDot prop={prop} />}</button>
        <Switch label={title} on={on} onChange={(next) => { onToggle(next); if (next) setOpen(true); }} />
      </div>
      {open && <div className={on ? undefined : "effect-off"}>{children}</div>}
    </div>
  );
}

/** Opacity first, then outline (text) and shadow with their details, and finally the reference switch. */
export function EffectsSection({ item, patch }: { item: DesignItem; patch: Patch }) {
  const shadow = item.shadow;
  const stroke = item.textStroke;
  const sh = shadow ?? SHADOW;
  const set = (change: Partial<Shadow>) => patch({ shadow: { ...sh, ...change } });
  const ol = stroke ?? { color: DESIGN.white, width: 2 };
  const setOutline = (change: Partial<{ color: string; width: number }>) => patch({ textStroke: { ...ol, ...change } });
  return (
    <Section title="EFFECTS">
      <SliderRow label="Opacity" prop="opacity" value={Math.round((item.opacity ?? 1) * 100)} onChange={(n) => patch({ opacity: n / 100 })} />
      {item.type === "text" && (
        <Effect prop="textStroke" title="Outline" on={!!stroke} onToggle={(on) => patch({ textStroke: on ? ol : undefined })}>
          <div className="two-col spaced">
            <Pair label="Color"><ColorChip value={ol.color} fallback={DESIGN.white} label="Outline color" onChange={(c) => setOutline({ color: c })} /></Pair>
            <Pair label="Thickness"><NumberField value={ol.width} min={0.25} max={20} step={0.25} places={2} unit="pt" onChange={(n) => setOutline({ width: n })} /></Pair>
          </div>
        </Effect>
      )}
      <Effect prop="shadow" title="Shadow" on={!!shadow} onToggle={(on) => patch({ shadow: on ? sh : undefined })}>
        <div className="two-col spaced">
          <Pair label="Offset X"><NumberField value={sh.x} min={-60} max={60} step={0.5} places={1} unit="pt" onChange={(n) => set({ x: n })} /></Pair>
          <Pair label="Offset Y"><NumberField value={sh.y} min={-60} max={60} step={0.5} places={1} unit="pt" onChange={(n) => set({ y: n })} /></Pair>
          <Pair label="Softness"><NumberField value={sh.blur} min={0} max={80} step={0.5} places={1} unit="pt" onChange={(n) => set({ blur: n })} /></Pair>
          <Pair label="Opacity"><NumberField value={Math.round(sh.opacity * 100)} min={0} max={100} step={5} places={0} unit="%" onChange={(n) => set({ opacity: n / 100 })} /></Pair>
        </div>
        <div className="color-row"><span>Color</span><input type="color" aria-label="Shadow color" value={sh.color} onChange={(e) => set({ color: e.target.value })} /></div>
      </Effect>
      <div className="effect-block">
        <div className="switch-row" title="A guide for you while designing (a scan, a mock-up). It is never printed and can be semi-transparent."><span>Reference only (won’t print)</span>
          <Switch label="Reference only" on={!!item.reference} onChange={(on) => patch(on ? { reference: true, opacity: (item.opacity ?? 1) === 1 ? 0.5 : item.opacity } : { reference: undefined, opacity: item.opacity === 0.5 ? undefined : item.opacity })} /></div>
      </div>
    </Section>
  );
}

/** Color effects for a picture: tint it, make it black and white, recolor an icon, or cut black or white out. */
export function ImageColorSection({ item, patch }: { item: DesignItem; patch: Patch }) {
  const fx: ImageFx = item.imageFx ?? {};
  // Defaults are not stored: an effect that does nothing is simply absent, so a picture with no effects is untouched.
  const set = (change: Partial<ImageFx>) => {
    const next: ImageFx = { ...fx, ...change };
    if (!next.hue) delete next.hue;
    if (next.saturation === 100 || next.saturation === undefined) delete next.saturation;
    if (next.brightness === 100 || next.brightness === undefined) delete next.brightness;
    if (next.contrast === 100 || next.contrast === undefined) delete next.contrast;
    if (!next.grayscale) delete next.grayscale;
    if (!next.overlay) delete next.overlay;
    if (!next.cutout) delete next.cutout;
    patch({ imageFx: Object.keys(next).length ? next : undefined });
  };
  const changed = hasImageFx(item.imageFx);
  const overlay = fx.overlay;
  return (
    <Section title="COLOR">
      {/* Cut-out comes first: it works from the picture's own tones, and the color effects below then apply to what is left. */}
      <div className="cutout-block">
        <Pair label="Make transparent">
          <select className="select" value={fx.cutout?.remove ?? "none"} aria-label="Make transparent"
            onChange={(e) => (e.target.value === "none" ? set({ cutout: undefined }) : set({ cutout: { remove: e.target.value as "black" | "white", amount: fx.cutout?.amount ?? 40 } }))}>
            <option value="none">Nothing</option>
            <option value="white">White</option>
            <option value="black">Black</option>
          </select>
        </Pair>
        {fx.cutout && <SliderRow label="Threshold" value={fx.cutout.amount} onChange={(n) => set({ cutout: { ...fx.cutout!, amount: n } })} />}
      </div>
      <div className="switch-row" style={{ marginTop: 14 }}><span>Black and white</span><Switch label="Black and white" on={!!fx.grayscale} onChange={(on) => set({ grayscale: on })} /></div>
      <div className="two-col spaced">
        <Pair label="Hue"><NumberField value={fx.hue ?? 0} min={-180} max={180} step={1} places={0} unit="°" onChange={(n) => set({ hue: n })} /></Pair>
        <Pair label="Saturation"><NumberField value={fx.saturation ?? 100} min={0} max={300} step={1} places={0} unit="%" onChange={(n) => set({ saturation: n })} /></Pair>
        <Pair label="Brightness"><NumberField value={fx.brightness ?? 100} min={0} max={300} step={1} places={0} unit="%" onChange={(n) => set({ brightness: n })} /></Pair>
        <Pair label="Contrast"><NumberField value={fx.contrast ?? 100} min={0} max={300} step={1} places={0} unit="%" onChange={(n) => set({ contrast: n })} /></Pair>
      </div>

      <div className="effect-block">
        <Pair label="Color overlay">
          <select className="select" value={overlay?.mode ?? "none"} aria-label="Color overlay"
            onChange={(e) => (e.target.value === "none" ? set({ overlay: undefined }) : set({ overlay: { mode: e.target.value as "multiply" | "solid", color: overlay?.color ?? DESIGN.overlay, amount: overlay?.amount ?? (e.target.value === "solid" ? 100 : 60) } }))}>
            <option value="none">None</option>
            <option value="multiply">Tint (like a colored filter)</option>
            <option value="solid">Fill (one color, keeps the shape)</option>
          </select>
        </Pair>
        {overlay && (
          <div className="two-col spaced">
            <Pair label="Color"><ColorChip value={overlay.color} fallback={DESIGN.overlay} label="Overlay color" onChange={(c) => set({ overlay: { ...overlay, color: c } })} /></Pair>
            <Pair label="Amount"><NumberField value={overlay.amount} min={0} max={100} step={1} places={0} unit="%" onChange={(n) => set({ overlay: { ...overlay, amount: n } })} /></Pair>
          </div>
        )}
        {overlay?.mode === "solid" && <p className="hint">Turns every visible pixel this color. Good for changing an icon from black to any color.</p>}
      </div>

      {changed && <button className="link-button reset-fx" onClick={() => patch({ imageFx: undefined })}>Reset color effects</button>}
    </Section>
  );
}
