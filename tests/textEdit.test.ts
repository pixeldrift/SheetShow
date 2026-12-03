import { test } from "node:test";
import assert from "node:assert/strict";
import { changeChars, draftOf, patchFromDraft } from "../src/lib/textEdit";
import { fieldDisplayName } from "../src/lib/data";
import type { DesignItem } from "../src/types";

const t = (extra: Partial<DesignItem> = {}) => ({ id: "x", type: "text", x: 0, y: 0, w: 1, h: 1, text: "Hello world", ...extra }) as DesignItem;

test("a highlighted stretch gets character styles; nothing highlighted styles the whole text", () => {
  const some = changeChars("Hello world", undefined, { from: 0, to: 5 }, { weight: 700 });
  assert.deepEqual(some.runs, [{ from: 0, to: 5, style: { weight: 700 } }]);
  assert.deepEqual(some.boxPatch, {});
  const whole = changeChars("Hello world", [{ from: 0, to: 5, style: { weight: 700, color: "#f00" } }], null, { weight: 400 });
  assert.deepEqual(whole.boxPatch, { weight: 400 });
  assert.deepEqual(whole.runs, [{ from: 0, to: 5, style: { color: "#f00" } }]);
});
test("paragraph settings cover whole paragraphs even for a partial highlight", () => {
  const { runs } = changeChars("one\ntwo", undefined, { from: 5, to: 6 }, { align: "center" });
  assert.deepEqual(runs, [{ from: 4, to: 7, style: { align: "center" } }]);
});
test("zero tracking on the whole text clears the setting", () => {
  assert.equal("letterSpacing" in changeChars("a", undefined, null, { letterSpacing: 0 }).boxPatch, true);
  assert.equal(changeChars("a", undefined, null, { letterSpacing: 0 }).boxPatch.letterSpacing, undefined);
});
test("linked text is edited as its token", () => {
  assert.equal(draftOf(t({ field: "first" })).draft, "{{first}}");
  assert.equal(draftOf(t()).draft, "Hello world");
});
test("a draft that is one known field stays a link; anything else is typed text", () => {
  assert.deepEqual(patchFromDraft(t(), "{{first}}", undefined, ["first"]), { field: "first", text: fieldDisplayName("first"), runs: undefined });
  assert.deepEqual(patchFromDraft(t(), "Hi {{first}}", undefined, ["first"]), { field: undefined, text: "Hi {{first}}", runs: undefined });
  assert.equal(patchFromDraft(t(), "Hello world", undefined, []), null, "no change, no edit");
});
