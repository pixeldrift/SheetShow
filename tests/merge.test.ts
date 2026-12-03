import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeMapped, mergeText } from "../src/lib/merge";

const rec = { first: "Maya", last: "Chen", title: "" } as never;

test("fields and conditions merge", () => {
  assert.equal(mergeText("{{first}} {{last}}", rec), "Maya Chen");
  assert.equal(mergeText("{{first}}{{?title}}, {{title}}{{/}}", rec), "Maya");
});
test("the merge map points each character back to the typed text", () => {
  const typed = "Hi {{first}} {{last}}";
  const m = mergeMapped(typed, rec);
  assert.equal(m.text, "Hi Maya Chen");
  assert.equal(m.src.length, m.text.length);
  assert.equal(m.src[0], 0);
  assert.equal(m.src[3], typed.indexOf("{{first}}"), "a field's text maps to its tag");
  assert.equal(m.src[8], typed.indexOf("{{last}}"));
});
