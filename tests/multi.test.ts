import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeItems, normalizeAngle } from "../src/lib/multi";
import type { DesignItem } from "../src/types";

const t = (extra: Partial<DesignItem>) => ({ id: "a", type: "text", x: 1, y: 1, w: 2, h: 1, fontSize: 12, color: "#000", ...extra }) as DesignItem;

test("shared values stay, differing values are blanked and listed", () => {
  const { item, mixed } = mergeItems([t({ id: "a", fontSize: 12 }), t({ id: "b", fontSize: 20 })]);
  assert.equal(item.color, "#000");
  assert.equal(item.fontSize, undefined);
  assert.ok(mixed.has("fontSize"));
  assert.ok(!mixed.has("color"));
});
test("angles fold into (-180, 180]", () => {
  assert.equal(normalizeAngle(190), -170);
  assert.equal(normalizeAngle(-180), 180);
  assert.equal(normalizeAngle(360), 0);
});
