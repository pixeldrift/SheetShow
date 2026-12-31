/**
 * The T-shirt preview is drawn at one real size, so a 3 inch design looks small on the chest and a 12 inch design looks big.
 * The outline is traced from a flat T-shirt drawing; its points are in drawing pixels, and everything here converts them to inches
 * measured from the top left corner of the design (the design sits on the chest at the chosen position).
 */
import type { Template } from "../types";

export type ShirtFit = Template["shirt"];
type Size = NonNullable<NonNullable<ShirtFit>["size"]>;
type Position = NonNullable<NonNullable<ShirtFit>["position"]>;

/** Across the chest, in inches, for each adult or youth size. */
export const SHIRT_SIZES: { id: Size; label: string; chest: number }[] = [
  { id: "youth", label: "Youth", chest: 16 },
  { id: "s", label: "Adult small", chest: 18 },
  { id: "m", label: "Adult medium", chest: 20 },
  { id: "l", label: "Adult large", chest: 22 },
  { id: "xl", label: "Adult XL", chest: 24 },
  { id: "xxl", label: "Adult 2XL", chest: 26 },
];
/** Where the design sits. `drop` is the gap below the neckline and `across` is how far toward the wearer's left, as a fraction of the chest. */
export const SHIRT_POSITIONS: { id: Position; label: string; drop: number; across: number }[] = [
  { id: "center", label: "Center chest", drop: 3, across: 0 },
  { id: "left", label: "Left chest (pocket area)", drop: 4, across: 0.2 },
  { id: "full", label: "Full front", drop: 2, across: 0 },
];

const size = (fit?: ShirtFit) => SHIRT_SIZES.find((s) => s.id === (fit?.size ?? "m")) ?? SHIRT_SIZES[2];
const position = (fit?: ShirtFit) => SHIRT_POSITIONS.find((p) => p.id === (fit?.position ?? "center")) ?? SHIRT_POSITIONS[0];
export const shirtChest = (fit?: ShirtFit) => size(fit).chest;
export const shirtSizeLabel = (fit?: ShirtFit) => size(fit).label.toLowerCase();

const BODY_PX = 550; // the body spans 315 to 865 in drawing pixels
export const CENTER_PX = 590; // the middle of the body
const NECKLINE_PX = 252; // the bottom of the collar curve, at the center

/** Inches of the drawing per drawing pixel (how big strokes and soft effects should be). */
export const shirtScale = (fit?: ShirtFit) => shirtChest(fit) / BODY_PX;

/** A point of the shirt drawing in inches, for a design `w` inches wide. */
export const shirtPoint = (px: number, py: number, w: number, fit?: ShirtFit): [number, number] => {
  const k = shirtScale(fit), p = position(fit);
  const topPx = NECKLINE_PX + p.drop / k;
  return [(px - CENTER_PX) * k + w / 2 - p.across * shirtChest(fit), (py - topPx) * k];
};

const LEFT_PX = 92, RIGHT_PX = 1087, COLLAR_TOP_PX = 130, HEM_PX = 945;
/** Room under the hem for the size note, in inches. */
const NOTE_IN = 1.6;

/** The area the shirt needs around a design of this size (inches). The design stays where it is, so the area may be off center. */
export function shirtExtent(w: number, h: number, fit?: ShirtFit) {
  const top = shirtPoint(0, COLLAR_TOP_PX, w, fit)[1], bottom = shirtPoint(0, HEM_PX, w, fit)[1] + NOTE_IN;
  return { w: Math.max((RIGHT_PX - LEFT_PX) * shirtScale(fit), w + 2), h: 2 * Math.max(h / 2 - top, bottom - h / 2) };
}
