import test from "node:test";
import assert from "node:assert/strict";
import { cardViewFlags, reviveCardView } from "../src/lib/cardView";
import { finishFor, finishOf } from "../src/lib/finish";
import { averyPresets } from "../src/lib/data";

test("a template with a finish has three views and shows the finish only in the third", () => {
  assert.deepEqual(cardViewFlags("bleed", "button", true), { view: "bleed", showBleed: true, finish: undefined });
  assert.deepEqual(cardViewFlags("face", "card", true), { view: "face", showBleed: false, finish: undefined });
  assert.deepEqual(cardViewFlags("finish", "badge", true), { view: "finish", showBleed: false, finish: "badge" });
});

test("a plain template falls back from the finish view to the face, and has no bleed to show without one", () => {
  assert.equal(cardViewFlags("finish", "plain", true).view, "face");
  assert.equal(cardViewFlags("finish", "plain", true).finish, undefined);
  assert.equal(cardViewFlags("bleed", "card", false).showBleed, false);
});

test("stored views from before the rename still work, and junk is ignored", () => {
  assert.equal(reviveCardView("button"), "finish");
  assert.equal(reviveCardView("face"), "face");
  assert.equal(reviveCardView("nope"), "bleed");
});

test("a round template is a button unless told otherwise, and every Avery sheet gets a finish that fits", () => {
  assert.equal(finishOf({ shape: "round" }), "button");
  assert.equal(finishOf({ shape: "round", finish: "sticker" }), "sticker");
  assert.equal(finishOf({}), "plain");
  const by = Object.fromEntries(averyPresets.flatMap((p) => [p.code, ...(p.aliases ?? [])].map((c) => [c, finishFor(p)])));
  assert.equal(by["5390"], "badge");
  assert.equal(by["8371"], "card");
  assert.equal(by["5160"], "sticker");
  assert.equal(by["5195"], "sticker");
  assert.ok(averyPresets.every((p) => finishFor(p) !== "plain"), "no Avery sheet is left plain");
});

import { finishRadius } from "../src/lib/finish";
test("labels and badges have softly rounded corners; cards and pins do not", () => {
  assert.ok(finishRadius("sticker") > 0 && finishRadius("badge") > 0);
  assert.equal(finishRadius("card"), 0);
  assert.equal(finishRadius("button"), 0);
});

import { cornerRadiusOf } from "../src/lib/finish";
test("the corner radius is the one set, else the finish's own, and round templates have none", () => {
  assert.equal(cornerRadiusOf({ finish: "sticker" }), finishRadius("sticker"));
  assert.equal(cornerRadiusOf({ finish: "sticker", cornerRadius: 0.2 }), 0.2);
  assert.equal(cornerRadiusOf({ finish: "card", cornerRadius: 0.1 }), 0.1);
  assert.equal(cornerRadiusOf({ shape: "round", cornerRadius: 0.2 }), 0);
  assert.equal(cornerRadiusOf({}), 0);
});
