import { test } from "node:test";
import assert from "node:assert/strict";
import { fitZoomFor, minZoomFor, pageAtCenter, pagePosition, panForPage, stackGeometry, STACK_GAP } from "../src/lib/stack";

const letter = { pageWidth: 8.5, pageHeight: 11 };

test("a column is one sheet wide; a grid picks columns by how many sheets", () => {
  assert.equal(stackGeometry("scroll", 5, [letter]).cols, 1);
  assert.deepEqual([1, 4, 9, 10].map((n) => stackGeometry("grid", n, [letter]).cols), [1, 2, 3, 4]);
});
test("cells fit the largest paper and include the gaps", () => {
  const g = stackGeometry("grid", 4, [letter, { pageWidth: 11, pageHeight: 17 }]);
  assert.equal(g.cellW, 11);
  assert.equal(g.cellH, 17);
  assert.equal(g.width, 2 * 11 + STACK_GAP);
  assert.deepEqual(pagePosition(g, 3), { x: 11 + STACK_GAP, y: 17 + STACK_GAP });
});
test("panning to a sheet and asking which sheet is centered agree", () => {
  const g = stackGeometry("scroll", 6, [letter]);
  for (const k of [0, 2, 5]) assert.equal(pageAtCenter(g, panForPage(g, k, 0.5, 6, 800), 0.5, 6), k);
  const grid = stackGeometry("grid", 6, [letter]);
  for (const k of [0, 3, 5]) assert.equal(pageAtCenter(grid, panForPage(grid, k, 0.5, 6, 800), 0.5, 6), k);
});
test("fit zoom leaves room for the panels; a column fits width only", () => {
  const whole = fitZoomFor({ w: 1000, h: 800 }, { w: 8.5, h: 11 }, false);
  const column = fitZoomFor({ w: 1000, h: 800 }, { w: 8.5, h: 11 }, true);
  assert.ok(column > whole);
  assert.ok(whole * 11 * 96 <= 650 + 1e-6);
});
test("a huge banner can zoom out past 10%; a card stops there", () => {
  assert.equal(minZoomFor(2, 0.1), 0.1);
  assert.equal(minZoomFor(0.04, 0.1), 0.02);
  assert.equal(minZoomFor(0.0001, 0.1), 0.005);
});
