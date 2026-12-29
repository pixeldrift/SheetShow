import { test } from "node:test";
import assert from "node:assert/strict";
import { SHIRT_CHEST_IN, NECK_TO_PRINT_IN, shirtPoint, shirtExtent } from "../src/lib/shirt.ts";

test("the shirt keeps one real size whatever the design size", () => {
  // the left and right edges of the body, in inches, for a small and a large design
  const span = (w: number) => shirtPoint(865, 500, w)[0] - shirtPoint(315, 500, w)[0];
  assert.ok(Math.abs(span(3) - SHIRT_CHEST_IN) < 1e-9);
  assert.ok(Math.abs(span(12) - SHIRT_CHEST_IN) < 1e-9);
  assert.equal(shirtExtent(3, 2).w, shirtExtent(12, 8).w);
});

test("the design is centered across the chest and starts below the neckline", () => {
  for (const w of [3, 12]) assert.ok(Math.abs(shirtPoint(590, 0, w)[0] - w / 2) < 1e-9);
  assert.ok(Math.abs(shirtPoint(590, 252, 5)[1] + NECK_TO_PRINT_IN) < 1e-9);
});

test("a design wider than the shirt still gets room", () => {
  assert.ok(shirtExtent(40, 20).w >= 42);
});
