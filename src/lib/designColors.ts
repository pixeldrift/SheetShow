/**
 * Colors that belong to the design, not to the interface.
 * What a new object starts with, the sample artwork, the pure black and white of print and mockup effects.
 * The interface (toolbars, panels, selection handles, canvas overlays) takes its colors from the tokens in
 * src/styles/01-tokens.css; see UI in ./uiColors.ts. Keep the two apart: a restyled interface must never recolor a design.
 */
export const DESIGN = {
  black: "#000000",
  white: "#ffffff",
  /** Text and line color for a new object. */
  ink: "#34443d",
  /** Fill for a new shape. */
  fill: "#e9eee9",
  /** Outline for a new shape; the second color of an every-other pattern. */
  stroke: "#cbd5cc",
  /** The starting overlay color on a picture. */
  overlay: "#d17c4b",
  /** Starting colors for the "change color when" rules. */
  ruleText: "#c0392b",
  ruleShape: "#d2692f",
  /** The shirt a new T-shirt design starts on, and the plastic slot of a badge. */
  shirt: "#f4b6c2",
  slot: "#e4e7e0",
  /** The sample business card a new project starts with. */
  sample: { paper: "#fbfaf7", bar: "#e28b55", company: "#b16b3f", name: "#26352f", title: "#66736d", label: "#9a9d91", email: "#47564f" },
} as const;
