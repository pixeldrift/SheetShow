/**
 * Interface colors for SVG drawn inside the canvas (selection handles, guides, placeholders). They are CSS variables, so they follow
 * the tokens in src/styles/01-tokens.css; nothing here is a color value. Design content colors live in ./designColors.ts.
 */
export const UI = {
  surface: "var(--surface)",
  ink2: "var(--ink-2)",
  ink3: "var(--ink-3)",
  ink4: "var(--ink-4)",
  line: "var(--line)",
  line2: "var(--line-2)",
  lineStrong: "var(--line-strong)",
  panel: "var(--panel)",
  canvas: "var(--canvas)",
  accent: "var(--accent)",
  accentInk: "var(--accent-ink)",
  accentEdge: "var(--accent-edge)",
  accentSoft: "var(--accent-soft)",
  accentWash: "var(--accent-wash)",
  /** A faint accent for the inside of a box: 10 to 15 percent. */
  accentTint: "rgb(var(--accent-rgb) / 13%)",
  accentTintLight: "rgb(var(--accent-rgb) / 10%)",
  amber: "var(--amber)",
  teal: "var(--teal)",
  /** Smart guides: the one hue that nothing else uses, so alignment lines stand out from the artwork. */
  guide: "var(--guide)",
  data: "var(--data)",
  dataTint: "rgb(var(--data-rgb) / 13%)",
  dataLine: "var(--data-mid)",
  dataSoft: "var(--data-soft)",
} as const;
