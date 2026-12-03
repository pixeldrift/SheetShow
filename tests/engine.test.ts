import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldsUsed, loadDocument, recordsFromSource, suggestFieldMap, validateDocument, type RecordSource } from "../src/engine";

const source = (fields: string[], rows: Record<string, string>[]): RecordSource => ({
  fields: () => fields.map((name) => ({ name })),
  count: () => rows.length,
  record: (i) => rows[i],
});

test("the design reports the fields it reads", () => {
  const doc = loadDocument(null);
  assert.ok(fieldsUsed(doc).length > 0);
});
test("missing fields are reported, mapped ones are not", () => {
  const doc = loadDocument(null);
  const used = fieldsUsed(doc);
  const empty = source([], [{}]);
  const bad = validateDocument(doc, empty);
  assert.equal(bad.ok, false);
  assert.ok(bad.issues.some((i) => i.code === "missing-field"));
  const full = source(used, [Object.fromEntries(used.map((f) => [f, "x"]))]);
  assert.equal(validateDocument(doc, full).ok, true);
  assert.equal(validateDocument(doc, source(used, [])).issues[0].code, "no-records");
});
test("a host can map differently named fields", () => {
  const doc = loadDocument(null);
  const used = fieldsUsed(doc);
  const renamed = source(used.map((f) => `ext_${f}`), [Object.fromEntries(used.map((f) => [`ext_${f}`, `v-${f}`]))]);
  const map = Object.fromEntries(used.map((f) => [f, `ext_${f}`]));
  assert.equal(validateDocument(doc, renamed, { map }).ok, true);
  assert.equal(recordsFromSource(renamed, map)[0][used[0]], `v-${used[0]}`);
  const guess = suggestFieldMap(doc, renamed);
  for (const f of used) assert.equal(guess[f], `ext_${f}`);
});
