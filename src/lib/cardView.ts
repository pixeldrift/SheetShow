/**
 * How the card is shown on the canvas and in the preview:
 * "bleed" shows everything that prints, out to the cut line (faded past the finished edge);
 * "face" shows only the finished front, without the part that wraps around the edge;
 * "button" (round templates) is the face with a bevel and highlight, as it looks once pressed into a pin.
 */
export type CardView = "bleed" | "face" | "button";

export const isCardView = (value: unknown): value is CardView => value === "bleed" || value === "face" || value === "button";

/** What a view means for a template: only round ones can be shaded, and a view with no bleed to show is the face. */
export function cardViewFlags(view: CardView, round: boolean, hasBleed: boolean) {
  const v: CardView = view === "button" && !round ? "face" : view;
  return { view: v, showBleed: v === "bleed" && (hasBleed || round), shaded: v === "button" && round };
}
