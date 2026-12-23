import test from "node:test";
import assert from "node:assert/strict";
import { radialPaths } from "../src/lib/radial.ts";

const nums = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

test("a ring of wedges has one finite path per segment", () => {
  const paths = radialPaths({ count: 12, inner: 60, gap: 4, corner: 8 }, 120);
  assert.equal(paths.length, 12);
  for (const p of paths) assert.ok(nums(p.d).every(Number.isFinite) && p.d.startsWith("M") && p.d.endsWith("Z"));
  assert.deepEqual(paths.map((p) => p.index), [...Array(12).keys()]);
});

test("pie slices, plain wedges and one whole ring all produce paths", () => {
  assert.equal(radialPaths({ count: 6, inner: 0 }, 100).length, 6);
  assert.equal(radialPaths({ count: 6, inner: 0, gap: 3, corner: 6 }, 100).length, 6);
  const ring = radialPaths({ count: 1, inner: 50 }, 100);
  assert.equal(ring.length, 1);
  assert.ok(ring[0].evenodd);
});

test("a ring of circles puts a circle in each segment, sized to fit", () => {
  const circles = radialPaths({ count: 8, inner: 60, shape: "circle", gap: 4 }, 120);
  assert.equal(circles.length, 8);
  assert.ok(nums(circles[0].d).every(Number.isFinite));
});

test("gaps too big for the segments leave nothing rather than a broken shape", () => {
  assert.deepEqual(radialPaths({ count: 100, inner: 10, gap: 500 }, 50), []);
});

test("the first segment starts at the top and goes clockwise", () => {
  const [first] = radialPaths({ count: 4, inner: 0 }, 100);
  const xs = nums(first.d);
  assert.ok(xs.some((n) => Math.abs(n - 100) < 0.1)); // its outer corner at 90° is on the right edge (x = 100)
});

import { linearCopies, sourceSize } from "../src/lib/repeater.ts";
import { radialCopies } from "../src/lib/radial.ts";

test("linear copies spread evenly from edge to edge", () => {
  const c = linearCopies({ count: 5, place: "even" }, 500, 50, 50, 50);
  assert.equal(c.length, 5);
  assert.equal(c[0].x, 0);
  assert.equal(c[4].x, 450);
  assert.equal(c[1].x - c[0].x, 112.5);
});

test("linear copies a fixed gap apart, or filling the length", () => {
  const gap = linearCopies({ count: 3, place: "gap", gap: 10 }, 500, 50, 50, 50);
  assert.deepEqual(gap.map((p) => p.x), [0, 60, 120]);
  const fill = linearCopies({ count: 1, place: "fill", gap: 10 }, 500, 50, 50, 50);
  assert.equal(fill.length, 8); // 8 copies need 8*50 + 7*10 = 470
});

test("one evenly placed copy is centered; copies are centered in the height", () => {
  const [one] = linearCopies({ count: 1, place: "even" }, 200, 100, 40, 20);
  assert.equal(one.x, 80);
  assert.equal(one.y, 40);
});

test("a source's size is its combined box, and radial copies sit at mid radius", () => {
  assert.deepEqual(sourceSize([{ x: 0, y: 0, w: 1, h: 2 }, { x: 0.5, y: 0.5, w: 2, h: 1 }] as never), { w: 2.5, h: 2 });
  const [a] = radialCopies({ count: 4, inner: 50, start: -45 }, 150); // first copy faces straight up
  assert.ok(Math.abs(a.x) < 0.01 && Math.abs(a.y + 100) < 0.01);
});

test("a grid: copies go across the columns and down the rows", () => {
  const g = linearCopies({ count: 3, rows: 2, place: "gap", gap: 10, rowGap: 20 }, 500, 500, 50, 50);
  assert.equal(g.length, 6);
  assert.deepEqual(g.map((p) => [p.x, p.y]), [[0, 0], [60, 0], [120, 0], [0, 70], [60, 70], [120, 70]]);
  const even = linearCopies({ count: 2, rows: 3, place: "even" }, 100, 200, 20, 20);
  assert.deepEqual(even.map((p) => p.y), [0, 0, 90, 90, 180, 180]);
});

import { copyBoxes } from "../src/lib/repeater.ts";
test("each copy of a repeater is a box other objects can snap to", () => {
  const boxes = copyBoxes({ id: "r", type: "repeater", x: 1, y: 1, w: 3, h: 1, repeater: { mode: "linear", shape: "objects", count: 3, place: "even", source: [{ id: "s", type: "rect", x: 0, y: 0, w: 0.5, h: 0.5 }] } } as never);
  assert.equal(boxes.length, 3);
  assert.deepEqual(boxes.map((b) => Math.round(b.x * 100) / 100), [1, 2.25, 3.5]);
  assert.equal(boxes[0].y, 1.25);
});
