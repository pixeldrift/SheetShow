import { test } from "node:test";
import assert from "node:assert/strict";
import { adaptSampleDesign, decideIncoming, needsFieldMatching } from "../src/lib/importFlow";
import { starterItems, starterRecords } from "../src/lib/data";
import type { DesignItem, RecordRow } from "../src/types";

const people = [{ First: "Ann", Last: "Lee", Title: "Boss", Company: "Acme", Email: "a@x.com", __id: "1" }] as RecordRow[];

test("real data asks, sample data does not", () => {
  assert.equal(decideIncoming({ records: [{ Name: "Zed", __id: "9" }] as RecordRow[], items: starterItems }), "choose");
  assert.equal(decideIncoming({ records: starterRecords, items: [] as DesignItem[] }), "sample");
  const custom = [...starterItems, { id: "n", type: "rect", x: 0, y: 0, w: 1, h: 1 } as DesignItem];
  assert.equal(decideIncoming({ records: starterRecords, items: custom }), "replace");
});
test("missing links are detected", () => {
  assert.equal(needsFieldMatching(starterItems, people), false);
  assert.equal(needsFieldMatching(starterItems, [{ Foo: "1" }] as RecordRow[]), true);
});
test("the sample design adapts or empties", () => {
  const adapted = adaptSampleDesign({ a: starterItems }, people);
  assert.ok(adapted.a.length > 0);
  const emptied = adaptSampleDesign({ a: starterItems }, [{ Foo: "1" }] as RecordRow[]);
  assert.deepEqual(emptied, { a: [] });
});
