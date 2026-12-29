import { Spline, AlignCenter, AlignLeft, AlignRight, CaseUpper, Italic, Underline } from "lucide-react";
import type { DesignItem } from "../../types";
import { curveAnchor, curveSide, toCurved, toStraight, type TextCurve } from "../../lib/curve";
import { MixedDot, NumberField, Pair, Section } from "../Fields";
import { FontPicker } from "../FontPicker";
import type { ObjectCtx } from "./objectContext";
import { DESIGN } from "../../lib/designColors";

export function TypographySection({ c }: { c: ObjectCtx }) {
  const { item, view, tx, ranged, styled, patch, setChar, mixed, fontLibrary, fitNote, instanceMode, onFitReview } = c;
  return (
    <>
          <Section title="TYPOGRAPHY">
            {ranged && <div className="range-banner" role="status"><span>Styling the <strong>{ranged.to - ranged.from} selected character{ranged.to - ranged.from === 1 ? "" : "s"}</strong><small> Alignment and line height apply to their whole paragraphs.</small></span><button type="button" className="link-button" onClick={() => tx!.onSelect(null)}>Whole text</button></div>}
            {!ranged && styled && styled.mixed.size > 0 && <p className="hint">This text has different styles in places. A change here applies to all of it.</p>}
            <Pair label="Font" prop="fontFamily"><FontPicker value={view.fontFamily} library={fontLibrary} onPick={(family) => setChar({ fontFamily: family })} /></Pair>
            <div className="two-col spaced">
              <Pair label="Font size" prop="fontSize"><NumberField value={view.fontSize ?? 12} min={4} max={200} step={1} unit="pt" onChange={(n) => setChar({ fontSize: n })} /></Pair>
              <Pair label="Text color" prop="color"><span className="color-chip"><input type="color" aria-label="Text color" value={view.color ?? DESIGN.ink} onChange={(e) => setChar({ color: e.target.value })} /></span></Pair>
            </div>
            <div className="format-row">
              <Pair label="Weight" prop="weight">
                <select className="select" aria-label="Weight (bold)" value={mixed("weight") ? "mixed" : view.weight ?? 500} onChange={(e) => setChar({ weight: Number(e.target.value) })}>
                  {mixed("weight") && <option value="mixed" disabled hidden>Mixed</option>}
                  <option value="400">Regular</option><option value="500">Medium</option><option value="600">Semibold</option><option value="700">Bold</option><option value="800">Extra bold</option>
                </select>
              </Pair>
              <div className="style-buttons" role="group" aria-label="Text style">
                <button aria-label="Italic" title="Italic" aria-pressed={!!view.italic} onClick={() => setChar({ italic: !view.italic })}><Italic size={15} /><MixedDot prop="italic" /></button>
                <button aria-label="Underline" title="Underline" aria-pressed={!!view.underline} onClick={() => setChar({ underline: !view.underline })}><Underline size={15} /><MixedDot prop="underline" /></button>
                <button aria-label="All caps" title="All caps" aria-pressed={!!view.caps} onClick={() => setChar({ caps: !view.caps })}><CaseUpper size={15} /><MixedDot prop="caps" /></button>
              </div>
            </div>
            <div className="format-row">
              <Pair label="Alignment" prop="align">
                <div className="align-buttons" role="group" aria-label="Text alignment">
                  {([["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]] as const).map(([value, Icon]) => (
                    <button key={value} aria-label={`Align ${value}`} aria-pressed={!mixed("align") && (view.align ?? "left") === value} className={!mixed("align") && (view.align ?? "left") === value ? "active" : ""} onClick={() => setChar({ align: value })}><Icon size={15} /></button>
                  ))}
                </div>
              </Pair>
              <Pair label="Line height" prop="lineHeight"><NumberField value={view.lineHeight ?? 1.2} min={0.6} max={4} step={0.05} places={2} onChange={(n) => setChar({ lineHeight: n })} /></Pair>
            </div>
            <div className="two-col spaced">
              <Pair label="Tracking" prop="letterSpacing"><NumberField value={view.letterSpacing ?? 0} min={-200} max={1000} step={5} places={0} unit="‰" onChange={(v) => setChar({ letterSpacing: v })} /></Pair>
              <Pair label="Pair kerning" prop="kerning">
                <select className="select" aria-label="Pair kerning" value={mixed("kerning") ? "mixed" : item.kerning === false ? "off" : "on"} onChange={(e) => patch({ kerning: e.target.value === "off" ? false : undefined })}>
                  {mixed("kerning") && <option value="mixed" disabled hidden>Mixed</option>}
                  <option value="on">Auto</option><option value="off">Off</option>
                </select>
              </Pair>
            </div>
            <div className="two-col stack-narrow spaced">
              <Pair label="Autoscale" prop="autoFit">
                <select className="select" value={mixed("autoFit") ? "mixed" : item.autoFit ?? "off"} onChange={(e) => patch({ autoFit: e.target.value as DesignItem["autoFit"] })}>
                  {mixed("autoFit") && <option value="mixed" disabled hidden>Mixed</option>}
                  <option value="off">Fixed size</option>
                  <option value="shrink">Shrink to box</option>
                  <option value="width">One line</option>
                  <option value="fit">Fill the box</option>
                </select>
              </Pair>
              <Pair label="Overflow" prop="overflow">
                <select className="select" value={mixed("overflow") ? "mixed" : item.overflow ?? "spill"} onChange={(e) => patch({ overflow: e.target.value as DesignItem["overflow"] })}>
                  {mixed("overflow") && <option value="mixed" disabled hidden>Mixed</option>}
                  <option value="spill">Spill over</option>
                  <option value="clip">Clip</option>
                  <option value="cut">Truncate</option>
                  <option value="truncate">Truncate…</option>
                </select>
              </Pair>
            </div>
            <p className="hint">{(item.autoFit ?? "off") === "off" ? "Text stays at the size above." : item.autoFit === "shrink" ? "Text shrinks below the size above until it fits the box." : item.autoFit === "width" ? "Stays on one line and shrinks until it fits the width. Good for names." : "Text is sized to fill the box. Resize the box to change it."} If it still doesn’t fit: {({ spill: "it spills past the box", clip: "it is clipped at the box edge", cut: "whole words are dropped", truncate: "it is cut off with “…”" } as const)[item.overflow ?? "spill"]}.</p>
            {item.autoFit && item.autoFit !== "off" && (
              <div className="two-col spaced"><Pair label="Never smaller than" prop="minFontSize"><NumberField value={item.minFontSize ?? 4} min={2} max={200} step={0.5} places={1} unit="pt" onChange={(n) => patch({ minFontSize: n })} /></Pair></div>
            )}
            {fitNote && <p className={`hint ${fitNote.bad ? "warn" : ""}`}>{fitNote.text}{fitNote.bad && !instanceMode && <> <button className="link-button" onClick={onFitReview}>Review…</button></>}</p>}
          </Section>
          <Section title="TEXT ON A CURVE" defaultOpen={!!item.curve} spark={{ id: "curve", title: "Text on a curve", text: "Bends the text around a circle that fits its box, for the rim of a button or badge. Make the box square and put it over the artwork." }}>
            <button className="button wide" onClick={() => patch(item.curve ? { ...toStraight(item, item.curve), curve: undefined } : toCurved(item))}>
              {item.curve ? <><Spline size={14} /> Convert to straight text</> : <><Spline size={14} /> Convert to curved text</>}
            </button>
            {!item.curve && <p className="hint">The box becomes a square and the text bends around the circle that fits it.</p>}
            {item.curve && (() => {
              const curve = item.curve, side = curveSide(curve), anchor = curveAnchor(curve);
              const set = (change: Partial<TextCurve>) => patch({ curve: { ...curve, ...change } });
              return (
                <>
                  <Pair label="Position around the circle"><NumberField value={curve.start} min={-360} max={360} step={5} places={0} unit="°" onChange={(n) => set({ start: n })} /></Pair>
                  <p className="hint first">0° is the top, 90° the right, 180° the bottom. Alignment above says whether the text starts, centers or ends there.</p>
                  <Pair label="Letters face">
                    <div className="segmented" role="group" aria-label="Which way the letters face">
                      {(["outside", "inside"] as const).map((v) => <button key={v} aria-pressed={side === v} className={side === v ? "active" : ""} onClick={() => set({ side: v, anchor: undefined })}>{v === "outside" ? "Outward" : "Inward"}</button>)}
                    </div>
                  </Pair>
                  <Pair label="Hang from">
                    <div className="segmented" role="group" aria-label="Which edge of the text touches the circle">
                      {(["top", "bottom"] as const).map((v) => <button key={v} aria-pressed={anchor === v} className={anchor === v ? "active" : ""} onClick={() => set({ anchor: v })}>{v === "top" ? "Top of text" : "Bottom of text"}</button>)}
                    </div>
                  </Pair>
                </>
              );
            })()}
          </Section>
    </>
  );
}
