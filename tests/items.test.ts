import { test } from "node:test";
import assert from "node:assert/strict";
import { moveItems, patchItem, patchItems, removeItems, scaleItems, transformItems } from "../src/lib/items";
import type { DesignItem } from "../src/types";

const t = (id: string): DesignItem => ({ id, type: "text", x: 0, y: 0, w: 1, h: 1, fontSize: 10 }) as DesignItem;
const list = [t("a"), t("b"), t("c")];

test("untouched objects stay the very same objects", () => {
  const next = patchItem(list, "b", { x: 2 });
  assert.equal(next[0], list[0]);
  assert.equal(next[2], list[2]);
  assert.equal(next[1].x, 2);
});
test("several objects can be patched or removed at once", () => {
  assert.deepEqual(patchItems(list, ["a", "c"], { color: "#f00" }).map((i) => i.color), ["#f00", undefined, "#f00"]);
  assert.deepEqual(removeItems(list, ["a", "b"]).map((i) => i.id), ["c"]);
});
test("moving, scaling and transforming only write what each update carries", () => {
  assert.deepEqual(moveItems(list, [{ id: "a", x: 3, y: 4 }]).slice(0, 1).map((i) => [i.x, i.y]), [[3, 4]]);
  const scaled = scaleItems(list, [{ id: "a", x: 1, y: 1, w: 2, h: 2, fontSize: 20 }, { id: "b", x: 1, y: 1, w: 2, h: 2 }]);
  assert.equal(scaled[0].fontSize, 20);
  assert.equal(scaled[1].fontSize, 10, "size untouched when the update has none");
  assert.equal(transformItems(list, [{ id: "c", rotation: 45 }])[2].rotation, 45);
});
