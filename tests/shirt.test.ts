import { test } from "node:test";
import assert from "node:assert/strict";
import { shirtChest, shirtPoint, shirtExtent } from "../src/lib/shirt.ts";

test("the shirt keeps one real size whatever the design size", () => {
  // the left and right edges of the body, in inches, for a small and a large design
  const span = (w: number) => shirtPoint(865, 500, w)[0] - shirtPoint(315, 500, w)[0];
  assert.ok(Math.abs(span(3) - shirtChest()) < 1e-9);
  assert.ok(Math.abs(span(12) - shirtChest()) < 1e-9);
  assert.equal(shirtExtent(3, 2).w, shirtExtent(12, 8).w);
});

test("the design is centered across the chest and starts below the neckline", () => {
  for (const w of [3, 12]) assert.ok(Math.abs(shirtPoint(590, 0, w)[0] - w / 2) < 1e-9);
  assert.ok(Math.abs(shirtPoint(590, 252, 5)[1] + 3) < 1e-9);
});

test("a design wider than the shirt still gets room", () => {
  assert.ok(shirtExtent(40, 20).w >= 42);
});

test("size and position change the shirt, not the design", () => {
  assert.equal(shirtChest({ size: "xl" }), 24);
  const span = (fit: Parameters<typeof shirtPoint>[3]) => shirtPoint(865, 500, 4, fit)[0] - shirtPoint(315, 500, 4, fit)[0];
  assert.ok(span({ size: "youth" }) < span({ size: "xxl" }));
  // a left chest print sits toward the wearer's left (the viewer's right), so the shirt's center moves left of the design's center
  assert.ok(shirtPoint(590, 0, 4, { position: "left" })[0] < 2);
  assert.ok(shirtPoint(590, 252, 4, { position: "full" })[1] > shirtPoint(590, 252, 4, { position: "center" })[1]);
});
