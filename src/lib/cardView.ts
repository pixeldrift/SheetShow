import type { Finish } from "./finish";

/**
 * How the card is shown on the canvas and in the preview:
 * "bleed" shows everything that prints, out to the cut line (faded past the finished edge);
 * "face" shows only the finished front, without the part that wraps around the edge;
 * "finish" is the face as a physical thing: a pressed pin, a card with an edge, a glossy sticker, a badge with a lanyard slot.
 */
export type CardView = "bleed" | "face" | "finish";

export const isCardView = (value: unknown): value is CardView => value === "bleed" || value === "face" || value === "finish";
/** Stored choices from before the view was called "finish". */
export const reviveCardView = (value: unknown): CardView => (value === "button" ? "finish" : isCardView(value) ? value : "bleed");

/** What a view means for a template: a template with no finish has only bleed and face, and one with no bleed to show shows the face. */
export function cardViewFlags(view: CardView, finish: Finish, hasBleed: boolean) {
  const v: CardView = view === "finish" && finish === "plain" ? "face" : view;
  return { view: v, showBleed: v === "bleed" && hasBleed, finish: v === "finish" ? finish : undefined };
}
