import { SizePair } from "../SizePair";
import { useState } from "react";
import type { Bleed } from "../../types";
import { inchLabel } from "../../lib/bleed";
import { NumberField, Pair, Section } from "../Fields";
import { VariantsSection } from "../VariantSections";
import { StockPicker } from "../StockPicker";
import { PinPicker } from "../PinPicker";
import type { Props, MultiInfo } from "./types";
import { useCardShape } from "../CardShape";
import { FINISHES, type Finish } from "../../lib/finish";
import { NO_MIXED } from "./types";
import type { TextSel } from "./types";

export function TemplateSetup({ templateWidth, templateHeight, bleed, bleedInfo, onBleed, templateMargins, onTemplateMargins, onTemplateSize, scaleWithSize, onScaleWithSize, onTemplateRound, templateFinish, onTemplateFinish, templateMaterial, onTemplateMaterial, templateGlossy, onTemplateGlossy, templateRadius, onTemplateRadius, onPreset, onPin, variants, sheet }: Props) {
  const round = useCardShape() === "round";
  const [lockSize, setLockSize] = useState(false);
  return (
    <>
      <VariantsSection {...variants} />
      <PinPicker template={{ width: templateWidth, shape: round ? ("round" as const) : undefined }} onPin={onPin} />
      <Section title="TEMPLATE SIZE">
        {round
          ? <Pair label="Diameter"><NumberField value={templateWidth} min={0.1} step={0.05} unit="in" onChange={(n) => onTemplateSize(n, n)} /></Pair>
          : <SizePair width={templateWidth} height={templateHeight} min={0.1} unit="in" locked={lockSize} onLock={setLockSize}
              onChange={({ width, height }) => onTemplateSize(width ?? templateWidth, height ?? templateHeight)} />}
        <label className="check-row"><input type="checkbox" checked={scaleWithSize} onChange={(e) => onScaleWithSize(e.target.checked)} /><span>Scale the design with the size</span></label>
        <p className="hint">{scaleWithSize ? "Changing the width or height resizes everything on the template with it (text, shapes, borders, margins), keeping the proportions." : "Changing the width or height leaves the objects as they are."}</p>
        {round && <p className="hint first">{Number((templateWidth * 25.4).toFixed(1))} mm across. Button machines usually quote metric sizes: 25, 32, 37, 58 and 75 mm.</p>}
        <label className="check-row"><input type="checkbox" checked={round} onChange={(e) => onTemplateRound(e.target.checked)} /><span>Round (a circle, for button pins)</span></label>
        <Pair label="Physical look">
          <select className="select" aria-label="Physical look" value={templateFinish} onChange={(e) => onTemplateFinish(e.target.value as Finish)}>
            {FINISHES.filter((f) => f.id !== "button" || round).map((f) => <option key={f.id} value={f.id}>{f.label} · {f.detail}</option>)}
          </select>
        </Pair>
        <Pair label="Printed on">
          <span className="material-row">
            <input type="color" aria-label="Color of what it prints on" value={templateMaterial ?? "#ffffff"} onChange={(e) => onTemplateMaterial(e.target.value)} />
            <label className="check-row"><input type="checkbox" checked={templateGlossy} onChange={(e) => onTemplateGlossy(e.target.checked)} /><span>Glossy</span></label>
            {templateMaterial && <button type="button" className="button" onClick={() => onTemplateMaterial(undefined)}>None</button>}
          </span>
        </Pair>
        <p className="hint">The color of the shirt or paper stock, shown behind your design while you work. Glossy adds a plastic sheen in Preview (Face and Mockup views). Neither prints.</p>
        <p className="hint">Shown in Preview as the Mockup view, with an edge and shading. It never prints.</p>
        {!round && <Pair label="Corner radius"><NumberField value={templateRadius} min={0} max={1} step={0.01} places={3} unit="in" onChange={onTemplateRadius} /></Pair>}
        {!round && <p className="hint">Rounds the corners in the Face and look views. Label stock usually has a small radius. The printed artwork stays square.</p>}
      </Section>
      <Section title="MARGINS" defaultOpen={false} spark={{ id: "margins", title: "Safe area", text: "A dashed guide showing how far from the edge to keep text. It never prints, and objects can snap to it." }}>
        <div className="two-col">
          {(["top", "right", "bottom", "left"] as const).map((side) => {
            const m = templateMargins ?? { top: 0, right: 0, bottom: 0, left: 0 };
            return <Pair key={side} label={side[0].toUpperCase() + side.slice(1)}><NumberField value={m[side]} min={0} step={0.05} unit="in" onChange={(n) => onTemplateMargins({ ...m, [side]: n })} /></Pair>;
          })}
        </div>
        <p className="hint">A dashed teal guide on the template marks the safe area. It never prints.</p>
      </Section>
      <Section title="BLEED" defaultOpen={false} spark={{ id: "bleed", title: "Bleed", text: "Lets artwork run past the cut edge so a slightly off cut leaves no white sliver. Avery sheets use the largest amount that fits." }}>
        {(() => {
          const b: Bleed = bleed ?? { amount: 0, auto: false, policy: "limit" };
          const set = (change: Partial<Bleed>) => onBleed({ ...b, ...change });
          const shown = !bleed ? 0 : b.auto ? bleedInfo.max : b.amount;
          return (
            <>
              <Pair label="Bleed (inches)">
                <NumberField value={shown} min={0} step={0.0625} places={3} onChange={(n) => set({ amount: n, auto: false })} />
              </Pair>
              <label className="check-row bleed-auto"><input type="checkbox" checked={!!bleed && b.auto} onChange={(e) => set({ auto: e.target.checked, amount: e.target.checked ? b.amount : Math.min(b.amount || bleedInfo.max, bleedInfo.max) })} /> Automatic: the largest that fits</label>
              {!bleedInfo.standard && !bleedInfo.custom && !b.auto && (
                <div className="bleed-policy" role="radiogroup" aria-label="If the bleed does not fit">
                  <span>If the bleed doesn't fit the layout:</span>
                  <label className="check-row"><input type="radio" name="bleed-policy" checked={b.policy === "limit"} onChange={() => set({ policy: "limit" })} /> Limit the bleed to the gap</label>
                  <label className="check-row"><input type="radio" name="bleed-policy" checked={b.policy === "grow"} onChange={() => set({ policy: "grow" })} /> Widen the gaps to make room</label>
                </div>
              )}
              <p className="hint">
                {bleedInfo.max > 0
                  ? <>Most the layout holds: <strong>{inchLabel(bleedInfo.max)}</strong>, {bleedInfo.edgeLimited ? "the room to the edge of the page" : "half the space between the closest cards"}. </>
                  : <>There is no room for bleed: the cards touch each other or the page edge. </>}
                {bleedInfo.custom ? "On a hand-arranged page the bleed is always held to that." : bleedInfo.standard ? "Avery sheets always keep the bleed inside that." : b.auto ? "" : b.policy === "grow" ? "The gaps on the page layout widen to fit what you enter." : "A larger number is held to that."}{!b.auto && bleed && b.amount > bleedInfo.max + 0.0005 && bleedInfo.effective < b.amount - 0.0005 && <> You entered {inchLabel(b.amount)}.</>}
                {bleedInfo.effective > 0 && <> Printing with <strong>{inchLabel(bleedInfo.effective)}</strong> of bleed. A dashed orange line on the template shows where it ends; extend artwork to it.</>}
              </p>
            </>
          );
        })()}
      </Section>
      <StockPicker templateWidth={templateWidth} templateHeight={templateHeight} sheet={sheet} onPreset={onPreset} />
    </>
  );
}
