/**
 * The T-shirt preview is drawn at one real size, so a 3 inch design looks small on the chest and a 12 inch design looks big.
 * The outline is traced from a flat T-shirt drawing; its points are in drawing pixels, and everything here converts them to inches
 * measured from the top left corner of the design (the design sits on the chest, centered across it).
 */

/** Across the chest of the drawn shirt (an adult medium is about 20 inches). */
export const SHIRT_CHEST_IN = 20;
/** Where the top of the design sits: this far below the bottom of the neckline, the usual place for a chest print. */
export const NECK_TO_PRINT_IN = 3;

const BODY_PX = 550; // the body spans 315 to 865 in drawing pixels
const CENTER_PX = 590; // the middle of the body
const NECKLINE_PX = 252; // the bottom of the collar curve, at the center
const IN_PER_PX = SHIRT_CHEST_IN / BODY_PX;
const TOP_PX = NECKLINE_PX + NECK_TO_PRINT_IN / IN_PER_PX;

/** A point of the shirt drawing in inches, for a design `w` inches wide. */
export const shirtPoint = (px: number, py: number, w: number): [number, number] => [(px - CENTER_PX) * IN_PER_PX + w / 2, (py - TOP_PX) * IN_PER_PX];

/** Inches of the drawing per drawing pixel (how big strokes and soft effects should be). */
export const shirtScale = IN_PER_PX;

const LEFT_PX = 92, RIGHT_PX = 1087, COLLAR_TOP_PX = 130, HEM_PX = 945;
/** Room under the hem for the size note, in inches. */
const NOTE_IN = 1.6;

/** The area the shirt needs around a design of this size (inches), keeping the design centered in it. */
export function shirtExtent(w: number, h: number) {
  const top = shirtPoint(0, COLLAR_TOP_PX, w)[1], bottom = shirtPoint(0, HEM_PX, w)[1] + NOTE_IN;
  return { w: Math.max((RIGHT_PX - LEFT_PX) * IN_PER_PX, w + 2), h: 2 * Math.max(h / 2 - top, bottom - h / 2) };
}
