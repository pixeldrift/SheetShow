import test from "node:test";
import assert from "node:assert/strict";
import { cardViewFlags, isCardView } from "../src/lib/cardView";

test("round templates have three views and shade only in the button view", () => {
  assert.deepEqual(cardViewFlags("bleed", true, true), { view: "bleed", showBleed: true, shaded: false });
  assert.deepEqual(cardViewFlags("face", true, true), { view: "face", showBleed: false, shaded: false });
  assert.deepEqual(cardViewFlags("button", true, true), { view: "button", showBleed: false, shaded: true });
});

test("a rectangle falls back from the button view to the face, and has no bleed to show without one", () => {
  assert.equal(cardViewFlags("button", false, true).view, "face");
  assert.equal(cardViewFlags("button", false, true).shaded, false);
  assert.equal(cardViewFlags("bleed", false, false).showBleed, false);
});

test("stored values that are not views are ignored", () => {
  assert.equal(isCardView("face"), true);
  assert.equal(isCardView("nope"), false);
});
