import test from "node:test";
import assert from "node:assert/strict";
import { polystarPoints, polystarPath, clampPoly, describePoly, TRIANGLE, STAR } from "../src/lib/polystar.ts";

test("a triangle has three corners and fills its box", () => {
  const pts = polystarPoints(TRIANGLE, 0, 0, 100, 80);
  assert.equal(pts.length, 3);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  assert.ok(Math.abs(Math.min(...xs)) < 1e-9 && Math.abs(Math.max(...xs) - 100) < 1e-9);
  assert.ok(Math.abs(Math.min(...ys)) < 1e-9 && Math.abs(Math.max(...ys) - 80) < 1e-9);
  assert.ok(Math.abs(pts[0][0] - 50) < 1e-9 && Math.abs(pts[0][1]) < 1e-9, "the first corner points up, at the top center");
});

test("a star has twice as many corners as points, and the inner size pulls every second one in", () => {
  const pts = polystarPoints({ points: 5, inner: 50 }, 0, 0, 100, 100);
  assert.equal(pts.length, 10);
  const wide = polystarPoints({ points: 5, inner: 90 }, 0, 0, 100, 100);
  const c = (p: [number, number][]) => Math.hypot(p[1][0] - 50, p[1][1] - 50);
  assert.ok(c(pts) < c(wide));
});

test("100 percent is a plain polygon, and the numbers stay in range", () => {
  assert.equal(polystarPoints({ points: 6, inner: 100 }, 0, 0, 10, 10).length, 6);
  assert.deepEqual(clampPoly({ points: 1, inner: 500 }), { points: 3, inner: 100 });
  assert.deepEqual(clampPoly({ points: 99, inner: 0 }), { points: 24, inner: 100 });
  assert.match(polystarPath(STAR, 0, 0, 10, 10), /^M.*Z$/);
});

test("shapes are named for what they look like", () => {
  assert.equal(describePoly(TRIANGLE), "Triangle");
  assert.equal(describePoly(STAR), "5 point star");
  assert.equal(describePoly({ points: 6, inner: 100 }), "6 sided polygon");
});

test("rounded corners cut each corner back and keep the shape inside its box", () => {
  const sharp = polystarPath({ points: 3, inner: 100 }, 0, 0, 100, 100);
  const soft = polystarPath({ points: 3, inner: 100, round: 50 }, 0, 0, 100, 100);
  assert.ok(!sharp.includes("Q") && (soft.match(/Q/g) ?? []).length === 3);
  const nums = (soft.match(/-?\d+\.\d+/g) ?? []).map(Number);
  assert.ok(nums.every((n) => n >= -0.01 && n <= 100.01));
  assert.equal(clampPoly({ points: 5, inner: 50, round: 400 }).round, 100);
});
