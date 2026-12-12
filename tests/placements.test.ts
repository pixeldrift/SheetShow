import test from "node:test";
import assert from "node:assert/strict";

import { cardTransform, mirrorCardIn } from "../src/lib/placements";
test("mirror and turn combine into one transform", () => {
  assert.equal(cardTransform({}), "");
  assert.equal(cardTransform({ rotation: 180 }), "rotate(180deg)");
  assert.equal(cardTransform({ mirror: true }), "scaleX(-1)");
  assert.equal(cardTransform({ rotation: 90, mirror: true }), "rotate(90deg) scaleX(-1)");
  const list = mirrorCardIn([{ id: "a", x: 0, y: 0, number: 1 }], "a", true);
  assert.equal(list[0].mirror, true);
  assert.equal(mirrorCardIn(list, "a", false)[0].mirror, undefined);
});
