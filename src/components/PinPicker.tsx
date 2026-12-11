import { Circle } from "lucide-react";
import type { Sheet, Template } from "../types";
import { PIN_SIZES, pinName, pinWrap, type PinSize } from "../lib/pins";
import { Section } from "./Fields";

const near = (a: number, b: number) => Math.abs(a - b) < 0.006;

/** The button size the template currently is, if it is a round template at one of the standard sizes. */
export const matchedPin = (template: Pick<Template, "width" | "shape">): PinSize | undefined =>
  template.shape === "round" ? PIN_SIZES.find((s) => near(s.face, template.width)) : undefined;

/**
 * Button pin sizes in one tap, next to the Avery label sheets: each sets the round template, the safe area, the wrap around the edge
 * and a page laid out with as many buttons as fit. Your artwork stays as it is.
 */
export function PinPicker({ template, onPin }: { template: Pick<Template, "width" | "shape">; sheet?: Sheet; onPin: (size: PinSize) => void }) {
  const current = matchedPin(template);
  return (
    <Section title="BUTTON PINS" unit="ROUND">
      <p className="hint first">Pick your button size. The template becomes a circle, and the page fills with as many as fit.</p>
      <div className="pin-grid" role="group" aria-label="Button size">
        {PIN_SIZES.map((s) => (
          <button key={s.face} type="button" className={`pin-size${current?.face === s.face ? " active" : ""}`} aria-pressed={current?.face === s.face} onClick={() => onPin(s)}
            title={`Face ${pinName(s.face)} (${s.mm} mm), printed ${s.cut}″ circle wrapping ${pinWrap(s)}″ past the edge`}>
            <Circle size={Math.round(12 + s.face * 5)} strokeWidth={1.6} aria-hidden />
            <strong>{pinName(s.face)}</strong>
            <small>{s.mm} mm</small>
          </button>
        ))}
      </div>
    </Section>
  );
}
