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
