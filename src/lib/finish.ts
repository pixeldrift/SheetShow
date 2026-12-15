import type { LabelPreset, Template } from "../types";

/**
 * What a template looks like as a physical thing, shown over the artwork in the "as made" view (never printed).
 * "plain" has no extra look. Add a finish by adding it here and drawing it in components/FinishOverlay.
 */
export type Finish = "plain" | "card" | "sticker" | "badge" | "button" | "shirt";

export const FINISHES: { id: Finish; label: string; detail: string }[] = [
  { id: "plain", label: "Plain", detail: "No physical look" },
  { id: "card", label: "Card", detail: "Paper with a sheen and a thin edge, for cards and tags" },
  { id: "sticker", label: "Sticker", detail: "Glossy, with softly rounded corners" },
  { id: "badge", label: "Badge", detail: "A card with a slot for a lanyard" },
  { id: "shirt", label: "T-shirt", detail: "A shirt in the material color, for iron-on transfers" },
  { id: "button", label: "Button", detail: "Round pin with a bevel and highlight" },
];

export const finishLabel = (f: Finish) => FINISHES.find((x) => x.id === f)?.label ?? "Plain";

/** The finish a template uses: the one chosen, or a button for a round template, or plain. */
export const finishOf = (template: Pick<Template, "finish" | "shape">): Finish => template.finish ?? (template.shape === "round" ? "button" : "plain");

/** A reasonable finish for an Avery sheet, from what it is for. */
export function finishFor(preset: Pick<LabelPreset, "name"> & { category?: string }): Finish {
  const n = `${preset.name} ${preset.category ?? ""}`.toLowerCase();
  if (/badge/.test(n)) return "badge";
  if (/card|ticket|postcard/.test(n)) return "card";
  if (/label|address|shipping|sticker|file folder/.test(n)) return "sticker";
  return "plain";
}

/** The corner radius (inches) a finish rounds the face to: label stock and badges have softly rounded corners, cards and pins do not (a pin is round already). */
export const finishRadius = (f: Finish): number => (f === "sticker" ? 0.08 : f === "badge" ? 0.08 : 0);

/** The corner radius (inches) a template shows: the one set, or what its finish usually has. Round templates have none. */
export const cornerRadiusOf = (template: Pick<Template, "finish" | "shape" | "cornerRadius">): number =>
  template.shape === "round" ? 0 : Math.max(0, template.cornerRadius ?? finishRadius(finishOf(template)));

/** The badge's lanyard slot, in inches from the top-center of the card. */
export const LANYARD_SLOT = { w: 0.6, h: 0.13, top: 0.2 };
