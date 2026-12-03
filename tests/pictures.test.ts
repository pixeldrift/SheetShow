import { test } from "node:test";
import assert from "node:assert/strict";
import { checkedMessage, chosenPicturePatch, pictureBox, referenceItem, savedMessage, webUrlsFor, withPictureOverrides } from "../src/lib/pictures";
import type { Asset, DesignItem, RecordRow } from "../src/types";

const asset = { id: "a1", name: "wide.jpg", width: 400, height: 200 } as Asset;
const pic = (extra: Partial<DesignItem> = {}) => ({ id: "p", type: "image", x: 0, y: 0, w: 2, h: 1, ...extra }) as DesignItem;

test("a new picture is 1.2 inches wide and follows its proportions", () => {
  assert.deepEqual(pictureBox(asset), { w: 1.2, h: 0.6 });
  assert.deepEqual(pictureBox(), { w: 1.2, h: 1.2 });
});
test("a reference image fits the template and is locked, faded and unprinted", () => {
  const r = referenceItem(asset, { width: 3.5, height: 2 });
  assert.equal(r.w, 3.5);
  assert.equal(r.h, 1.75);
  assert.ok(r.reference && r.locked && r.opacity === 0.5);
});
test("choosing a picture keeps the box width; data-driven boxes keep their shape", () => {
  assert.equal(chosenPicturePatch(pic(), "asset", asset).h, 1);
  assert.equal("h" in chosenPicturePatch(pic({ imageSource: { mode: "column", column: "x" } as never }), "asset", asset), false);
  assert.deepEqual(chosenPicturePatch(pic(), "fallback", asset), { fallbackAssetId: "a1" });
});
test("hand-picked pictures are set and cleared per record", () => {
  const set = withPictureOverrides(pic(), { r1: "a1", r2: "a2" });
  assert.deepEqual(set.overrides, { r1: "a1", r2: "a2" });
  assert.deepEqual(withPictureOverrides(set, { r1: null }).overrides, { r2: "a2" });
});
test("web addresses are collected once, from the rule's matches and alternates", () => {
  const records = [{ __id: "1" }, { __id: "2" }] as RecordRow[];
  const resolver = { resolve: () => ({ kind: "web", url: "https://x.test/a.jpg", alternates: [{ kind: "web", url: "http://x.test/b.jpg" }] }) } as never;
  assert.deepEqual(webUrlsFor(pic(), records, resolver), ["https://x.test/a.jpg", "http://x.test/b.jpg"]);
});
test("status messages say what happened", () => {
  assert.equal(savedMessage(3, 3, []).kind, "ok");
  assert.match(savedMessage(2, 3, [{ reason: "404" }]).text, /Saved 2 of 3/);
  assert.equal(checkedMessage(4, []).text, "All 4 web pictures loaded.");
  assert.equal(checkedMessage(4, ["u"]).kind, "warn");
});
