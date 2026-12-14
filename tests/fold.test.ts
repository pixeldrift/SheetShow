import test from "node:test";
import assert from "node:assert/strict";
import { PAPER_PRESETS } from "../src/templates/paper.ts";
import { foldLines, foldViews } from "../src/lib/fold.ts";

const preset = (id: string) => PAPER_PRESETS.find((p) => p.id === id)!.project;

test("a tent folds along each pair of rows, a side fold along the middle of each pair of columns", () => {
  const tent = preset("place-card");
  const lines = foldLines(tent.sheet, tent.template.width, tent.template.height);
  assert.deepEqual(lines, [{ orient: "h", at: 3 }, { orient: "h", at: 7 }]);
  const card = preset("folded-card");
  const outside = card.pages!.find((p) => p.id === "outside")!.sheet;
  assert.deepEqual(foldLines(outside, card.template.width, card.template.height), [{ orient: "v", at: 4.25 }]);
  assert.deepEqual(foldLines({ ...outside, fold: undefined }, 4.25, 5.5), []);
});

test("the folded card shows front, inside and back; the tent shows front and back", () => {
  const card = preset("folded-card");
  const pages = card.pages!.map((p) => p.sheet);
  const c = foldViews(pages, card.template.width, card.template.height, 1)!;
  assert.deepEqual(c.views.map((v) => v.id), ["front", "inside", "back"]);
  assert.equal(c.views[0].faces[0].variantId, "cover");
  assert.equal(c.views[2].faces[0].variantId, "back");
  assert.deepEqual(c.views[1].faces.map((f) => f.variantId), ["left", "right"]);
  const tent = preset("place-card");
  const t = foldViews([tent.sheet], tent.template.width, tent.template.height, 2)!;
  assert.deepEqual(t.views.map((v) => v.id), ["front", "back"]);
  assert.equal(foldViews([preset("id-card").sheet], 2.125, 3.375, 1), null);
});
