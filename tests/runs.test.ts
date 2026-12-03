import { test } from "node:test";
import assert from "node:assert/strict";
import { applyStyle, normalizeRuns, paragraphSpan, remapRuns, selectionStyle, stripKeys } from "../src/lib/runs";
import type { DesignItem } from "../src/types";

const bold = { weight: 700 };
const item = (extra: Partial<DesignItem>) => ({ id: "x", type: "text", x: 0, y: 0, w: 1, h: 1, fontSize: 12, ...extra }) as DesignItem;

test("a style applies to a range, and overlaps split", () => {
  let r = applyStyle(undefined, 2, 6, bold, 10);
  assert.deepEqual(r, [{ from: 2, to: 6, style: bold }]);
  r = applyStyle(r, 4, 8, { color: "#f00" }, 10);
  assert.deepEqual(r, [{ from: 2, to: 4, style: bold }, { from: 4, to: 6, style: { weight: 700, color: "#f00" } }, { from: 6, to: 8, style: { color: "#f00" } }]);
  assert.equal(applyStyle(r, 2, 8, { weight: undefined, color: undefined }, 10), undefined);
});
test("runs follow edits", () => {
  assert.deepEqual(remapRuns("abcdef", "abXXcdef", [{ from: 2, to: 4, style: bold }]), [{ from: 4, to: 6, style: bold }]);
  assert.deepEqual(remapRuns("abcdef", "abXcdef", [{ from: 1, to: 2, style: bold }]), [{ from: 1, to: 3, style: bold }], "typing at the end continues the run");
  assert.deepEqual(remapRuns("abcdef", "abXcdef", [{ from: 2, to: 4, style: bold }]), [{ from: 3, to: 5, style: bold }], "typing at the start does not");
  assert.deepEqual(remapRuns("abcdef", "adef", [{ from: 1, to: 5, style: bold }]), [{ from: 1, to: 3, style: bold }]);
});
test("selection style reports mixed values", () => {
  const runs = [{ from: 0, to: 3, style: { fontSize: 20 } }];
  assert.equal(selectionStyle(item({ runs }), 0, 6).mixed.has("fontSize"), true);
  assert.equal(selectionStyle(item({ runs }), 0, 3).style.fontSize, 20);
});
test("strip and normalize", () => {
  assert.deepEqual(stripKeys([{ from: 0, to: 3, style: { fontSize: 20, weight: 700 } }], ["fontSize"], 10), [{ from: 0, to: 3, style: bold }]);
  assert.equal(normalizeRuns([{ from: 2, to: 2, style: bold }], 5), undefined);
});
test("paragraph span covers whole paragraphs including the line break", () => {
  assert.deepEqual(paragraphSpan("one\ntwo\nthree", 5, 6), [4, 8]);
  assert.deepEqual(paragraphSpan("one\ntwo\nthree", 1, 9), [0, 13]);
});
