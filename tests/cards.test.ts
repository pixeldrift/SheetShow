import { test } from "node:test";
import assert from "node:assert/strict";
import { addCardTo, duplicateCardIn, moveCardIn, numberCardIn, removeCardFrom, rotateCardIn } from "../src/lib/placements";
import type { Placement } from "../src/types";

const card = { w: 3, h: 2 }, page = { pageWidth: 8.5, pageHeight: 11 };
const c = (id: string, x: number, y: number, number = 1): Placement => ({ id, x, y, number });

test("cards move, renumber and never go below record 1", () => {
  assert.deepEqual(moveCardIn([c("a", 0, 0)], "a", 1, 2)[0], { id: "a", x: 1, y: 2, number: 1 });
  assert.equal(numberCardIn([c("a", 0, 0)], "a", -4)[0].number, 1);
});
test("rotating keeps the center and stays on the page", () => {
  const [r] = rotateCardIn([c("a", 0, 0)], "a", "next", card, page);
  assert.equal(r.rotation, 90);
  assert.ok(r.x >= 0 && r.y >= 0);
  assert.equal(rotateCardIn([r], "a", 0, card, page)[0].rotation, undefined);
});
test("a new card takes the next record number, or 1 when all cards repeat one record", () => {
  const each = addCardTo([c("a", 0, 0, 1), c("b", 4, 0, 2)], card, page, "n");
  assert.equal(each[2].number, 3);
  const same = addCardTo([c("a", 0, 0, 1), c("b", 4, 0, 1)], card, page, "n");
  assert.equal(same[2].number, 1);
});
test("duplicates are nudged; the last card cannot be removed", () => {
  const list = duplicateCardIn([c("a", 1, 1)], "a", "b");
  assert.deepEqual([list[1].x, list[1].y], [1.2, 1.2]);
  assert.equal(removeCardFrom([c("a", 0, 0)], "a").length, 1);
  assert.equal(removeCardFrom(list, "b").length, 1);
});
