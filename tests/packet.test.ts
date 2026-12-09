import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSequence, defaultPlan, describePlan, sheetIndexOf } from "../src/lib/packet";
import type { Plan, Sheet } from "../src/types";

const card = { w: 3.5, h: 2 };
/** A sheet that shows `n` different records (n cards, each its own number). */
const sheetOf = (n: number): Sheet => ({
  pageWidth: 8.5, pageHeight: 11, columns: 1, rows: 1, gapX: 0, gapY: 0, marginX: 0, marginY: 0,
  placements: Array.from({ length: n }, (_, i) => ({ id: `c${i}`, x: 0, y: i, number: i + 1 })),
} as Sheet);
const sheets = { badges: sheetOf(8), letter: sheetOf(1), back: sheetOf(1) };
const seq = (plan: Plan, records: number) => buildSequence(plan, sheets, card.w, card.h, records);

test("a single page design prints as many sheets as the records need", () => {
  const out = seq(defaultPlan("badges"), 20);
  assert.deepEqual(out.map((s) => [s.base, s.limit]), [[0, 20], [8, 20], [16, 20]]);
});
test("with no records there is still one blank sheet to show", () => {
  assert.deepEqual(seq(defaultPlan("badges"), 0), [{ pageId: "badges", base: 0, limit: 0, group: 0 }]);
});
test("steps print one after the other for every record when there are no packets", () => {
  const plan: Plan = { group: 0, steps: [{ id: "1", pageId: "badges" }, { id: "2", pageId: "letter" }] };
  const out = seq(plan, 3);
  assert.deepEqual(out.map((s) => s.pageId), ["badges", "letter", "letter", "letter"]);
});
test("collating by record gives each record all of its pages together", () => {
  const plan: Plan = { group: 1, steps: [{ id: "1", pageId: "letter" }, { id: "2", pageId: "back" }] };
  const out = seq(plan, 2);
  assert.deepEqual(out.map((s) => [s.pageId, s.base, s.group]), [["letter", 0, 0], ["back", 0, 0], ["letter", 1, 1], ["back", 1, 1]]);
});
test("a step with a rule only prints in the packets it names", () => {
  const plan: Plan = { group: 1, steps: [{ id: "1", pageId: "letter" }, { id: "2", pageId: "back", when: { start: 2, every: 2 } }] };
  const out = seq(plan, 4);
  assert.deepEqual(out.map((s) => s.pageId), ["letter", "letter", "back", "letter", "letter", "back"]);
});
test("steps pointing at a deleted page are ignored", () => {
  const plan: Plan = { group: 0, steps: [{ id: "1", pageId: "gone" }] };
  assert.deepEqual(seq(plan, 5), []);
});
test("a record is found on the first sheet that shows it", () => {
  const out = seq(defaultPlan("badges"), 20);
  const per = (id: string) => (id === "badges" ? 8 : 1);
  assert.equal(sheetIndexOf(out, 0, per), 0);
  assert.equal(sheetIndexOf(out, 9, per), 1);
  assert.equal(sheetIndexOf(out, 19, per), 2);
  assert.equal(sheetIndexOf(out, 99, per), -1);
});
test("the summary says what will print", () => {
  const name = (id: string) => id;
  assert.match(describePlan(defaultPlan("badges"), name, 3, 20), /Prints 20 records on 3 sheets/);
  assert.match(describePlan({ group: 1, steps: [{ id: "1", pageId: "a" }, { id: "2", pageId: "b" }] }, name, 4, 2), /Collated by record: a, b/);
});

import { fillWithSeries } from "../src/lib/placements";
test("a series of templates repeats across the sheet in reading order", () => {
  const list = [0, 1, 2, 3, 4, 5].map((i) => ({ id: `c${i}`, x: (i % 3) * 2, y: Math.floor(i / 3) * 2, number: i + 1 }));
  const out = fillWithSeries(list, [{ variantId: "a", count: 2 }, { variantId: "b", count: 1 }], true);
  assert.deepEqual(out.map((p) => p.variantId), ["a", "a", "b", "a", "a", "b"]);
  assert.ok(out.every((p) => p.number === 1), "every card shows the same record, so no data is needed");
  assert.deepEqual(fillWithSeries(list, [{ variantId: "a", count: 0 }], true), list, "an empty series changes nothing");
  assert.deepEqual(fillWithSeries(list, [{ variantId: "a", count: 1 }], false).map((p) => p.number), [1, 2, 3, 4, 5, 6], "numbers stay when the sheets use records");
});
