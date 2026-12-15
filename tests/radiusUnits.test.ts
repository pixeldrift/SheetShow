import test from "node:test";
import assert from "node:assert/strict";
import { convertRadius, cornerRadii } from "../src/lib/shape";
import type { DesignItem } from "../src/types";

test("corner rounding can be set in percent, pixels or inches", () => {
  const item = (radius: number, radiusUnit: "pct" | "px" | "in") => ({ radius, radiusUnit }) as DesignItem;
  assert.deepEqual(cornerRadii(item(10, "pct"), 200, 100), [10, 10, 10, 10]); // 10% of the shorter side (100 px)
  assert.deepEqual(cornerRadii(item(12, "px"), 200, 100), [12, 12, 12, 12]);
  assert.deepEqual(cornerRadii(item(0.25, "in"), 200, 100), [24, 24, 24, 24]); // 0.25 in = 24 px
  assert.deepEqual(cornerRadii(item(5, "in"), 200, 100), [50, 50, 50, 50]); // limited to half the shorter side
});

test("converting between units keeps the same rounding", () => {
  assert.equal(convertRadius(0.25, "in", "px", 100), 24);
  assert.equal(convertRadius(24, "px", "in", 100), 0.25);
  assert.equal(convertRadius(24, "px", "pct", 100), 24);
  assert.equal(convertRadius(0.5, "in", "pct", 96), 50);
  assert.equal(convertRadius(10, "pct", "in", 96), 0.1);
});
