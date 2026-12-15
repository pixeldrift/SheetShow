import type { DesignItem, Project } from "../types";
import { PIN_SIZES, mmOf, packCircles, pinSizeText, pinWrap, type PinSize } from "../lib/pins";
import type { TemplatePreset } from "./presets";

const RED = "#b3272d", BLUE = "#1f3a6b", CREAM = "#f6ecc9";
const circle = (id: string, x: number, y: number, d: number, o: Partial<DesignItem>): DesignItem =>
  ({ id, type: "rect", x, y, w: d, h: d, radius: 50, radiusUnit: "pct", visible: true, ...o });
const text = (id: string, x: number, y: number, w: number, h: number, value: string, o: Partial<DesignItem>): DesignItem =>
  ({ id, type: "text", x, y, w, h, text: value, align: "center", weight: 800, visible: true, ...o });

/** Artwork scaled from a 2¼″ button: a cream face, a blue ring, "VOTE FOR" over a big red name from the data. */
function artwork(size: PinSize): DesignItem[] {
  const f = size.face, k = f / 2.25, wrap = pinWrap(size), cut = size.cut;
  return [
    circle("back", -wrap, -wrap, cut, { fill: CREAM, stroke: "none" }),
    circle("ring", 0.25 * k, 0.25 * k, f - 0.5 * k, { fill: "none", stroke: BLUE, strokeWidth: 3 * k }),
    // The slogan and the stars curve around the ring (see lib/curve.ts): the box is the circle they follow.
    text("vote", 0.33 * k, 0.33 * k, f - 0.66 * k, f - 0.66 * k, "VOTE FOR", { fontSize: 18 * k, color: BLUE, letterSpacing: 60, align: "center", curve: { start: 0 } }),
    text("name", 0.45 * k, 0.78 * k, f - 0.9 * k, 0.75 * k, "{{name}}", { fontSize: 44 * k, color: RED, autoFit: "width", minFontSize: 12, caps: true }),
    text("stars", 0.33 * k, 0.33 * k, f - 0.66 * k, f - 0.66 * k, "★  ★  ★", { fontSize: 14 * k, color: BLUE, align: "center", curve: { start: 180, side: "inside" } }),
  ];
}

/** The safe area: about 8% of the face, in sixteenths of an inch (¹⁄₁₆″ on a 1″ button, ³⁄₁₆″ on 2¼″). */
export const safe = (size: PinSize) => Math.max(0.0625, Math.round((size.face * 0.0833) / 0.0625) * 0.0625);

const preset = (size: PinSize): TemplatePreset => {
  const project: Project = {
    version: 1, name: `${pinSizeText(size)} buttons`, fileName: "sample-candidates.csv",
    records: ["Pedro", "Kip", "Napoleon", "Deb", "Uncle Rico", "Summer"].map((name) => ({ name })),
    template: { width: size.face, height: size.face, shape: "round", margins: { top: safe(size), right: safe(size), bottom: safe(size), left: safe(size) }, bleed: { amount: pinWrap(size), auto: false, policy: "limit" } },
    sheet: { pageWidth: 8.5, pageHeight: 11, columns: 1, rows: 1, gapX: 0, gapY: 0, marginX: 0.25, marginY: 0.25, repeatMode: "next", cropMarks: false, placements: packCircles(8.5, 11, size) },
    fonts: [],
    items: artwork(size),
  };
  const per = project.sheet.placements?.length ?? 0;
  return {
    id: `button-${size.face}`,
    name: `Button pins · ${pinSizeText(size)}`,
    description: `Round pin-back buttons: the face is ${pinSizeText(size)} across, and the artwork is a ${size.cut}″ (${mmOf(size.cut)} mm) circle that wraps ${pinWrap(size)}″ (${(pinWrap(size) * 25.4).toFixed(1)} mm) past the edge onto the back. Sample: “Vote for Pedro”.`,
    stock: `Letter paper · ${per} per sheet`,
    project,
  };
};

/** One button in the gallery (the others only differ in size: pick a size under Button pins in the template settings). */
export const PIN_PRESETS: TemplatePreset[] = PIN_SIZES.filter((s) => s.face === 2.25).map(preset);
