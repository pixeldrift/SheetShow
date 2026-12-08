import test from "node:test";
import assert from "node:assert/strict";
import { baselineRadius, curveAnchor, curvePath, onCircle } from "../src/lib/curve";

test("angles run clockwise from the top", () => {
  const top = onCircle(0, 0, 10, 0), right = onCircle(0, 0, 10, 90), bottom = onCircle(0, 0, 10, 180);
  assert.ok(Math.abs(top.y + 10) < 1e-9 && Math.abs(right.x - 10) < 1e-9 && Math.abs(bottom.y - 10) < 1e-9);
});

test("the anchor defaults to the edge that keeps text inside the circle", () => {
  assert.equal(curveAnchor({ start: 0 }), "top");
  assert.equal(curveAnchor({ start: 0, side: "inside" }), "bottom");
  assert.equal(curveAnchor({ start: 0, side: "inside", anchor: "top" }), "top");
});

test("hanging from the top or the bottom moves the baseline by the cap height", () => {
  const fp = 20, cap = fp * 0.72;
  assert.equal(baselineRadius({ start: 0, side: "outside", anchor: "bottom" }, 100, fp), 100);
  assert.ok(Math.abs(baselineRadius({ start: 0, side: "outside", anchor: "top" }, 100, fp) - (100 - cap)) < 1e-9);
  assert.ok(Math.abs(baselineRadius({ start: 0, side: "inside", anchor: "top" }, 100, fp) - (100 + cap)) < 1e-9);
});

test("outside text runs clockwise and inside text counterclockwise, centered on the chosen angle", () => {
  const out = curvePath({ start: 90 }, 0, 0, 100, 10, "center"), inn = curvePath({ start: 90, side: "inside" }, 0, 0, 100, 10, "center");
  assert.match(out.d, /A\S+ \S+ 0 1 1/);
  assert.match(inn.d, /A\S+ \S+ 0 1 0/);
  assert.equal(out.offset, "50%");
  // A centered path begins opposite the angle, so its midpoint is at the angle itself.
  const begin = /^M(-?[\d.]+) (-?[\d.]+)/.exec(out.d)!;
  assert.ok(Math.abs(Number(begin[1]) + (100 - 10 * 0.72)) < 0.01 && Math.abs(Number(begin[2])) < 0.01, "begins at the left for a text centered on the right");
});

import { toCurved, toStraight } from "../src/lib/curve";
test("converting to curved text and back keeps the center and restores the box", () => {
  const box = { x: 1, y: 2, w: 3, h: 0.5 };
  const c = toCurved(box);
  assert.equal(c.w, 3); assert.equal(c.h, 3);
  assert.ok(Math.abs(c.x + c.w / 2 - 2.5) < 1e-9 && Math.abs(c.y + c.h / 2 - 2.25) < 1e-9);
  const back = toStraight(c, c.curve);
  assert.deepEqual(back, box);
});
