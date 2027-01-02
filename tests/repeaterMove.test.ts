import test from "node:test";
import assert from "node:assert/strict";
import { addToRepeater, takeOutOfRepeater, sourceOnPage, firstCopyOrigin, releaseRepeater, copiesToLayers } from "../src/lib/repeater.ts";
import type { DesignItem } from "../src/types.ts";

const box = (id: string, x: number, y: number, w = 0.5, h = 0.5): DesignItem => ({ id, type: "rect", x, y, w, h, fill: "#ccc", visible: true } as DesignItem);
const repeater = (): DesignItem => ({ id: "r", type: "repeater", x: 1, y: 1, w: 4, h: 0.5, name: "Repeater", visible: true,
  repeater: { mode: "linear", shape: "objects", place: "gap", count: 4, gap: 0.1, inner: 0, source: [box("a", 0, 0)] } } as DesignItem);

test("a dropped object joins the pattern and stays where it is on the first copy", () => {
  const extra = box("b", 1.6, 1.0, 0.3, 0.3); // to the right of the first copy, on the page
  const list = addToRepeater([repeater(), extra], "r", ["b"]);
  assert.equal(list.length, 1);
  const rep = list[0];
  assert.equal(rep.repeater!.source!.length, 2);
  const page = sourceOnPage(rep);
  const b = page.find((s) => s.id === "b")!, a = page.find((s) => s.id === "a")!;
  assert.ok(Math.abs(b.x - 1.6) < 1e-3 && Math.abs(b.y - 1.0) < 1e-3);
  assert.ok(Math.abs(a.x - 1) < 1e-3 && Math.abs(a.y - 1) < 1e-3);
});

test("an object dropped to the left of the first copy moves the repeater so nothing shifts", () => {
  const list = addToRepeater([repeater(), box("c", 0.2, 1.2)], "r", ["c"]);
  const page = sourceOnPage(list[0]);
  assert.ok(Math.abs(page.find((s) => s.id === "c")!.x - 0.2) < 1e-3);
  assert.ok(Math.abs(page.find((s) => s.id === "a")!.x - 1) < 1e-3);
  assert.ok(list[0].repeater!.source!.every((s) => s.x >= 0 && s.y >= 0));
});

test("taking an object out leaves an ordinary object at the same spot, and the rest does not move", () => {
  const two = addToRepeater([repeater(), box("b", 1.6, 1.0, 0.3, 0.3)], "r", ["b"]);
  const before = sourceOnPage(two[0]).find((s) => s.id === "a")!;
  const out = takeOutOfRepeater(two, "r", "b", "r", true, "n1");
  assert.equal(out.length, 2);
  const moved = out.find((i) => i.id === "n1")!;
  assert.ok(Math.abs(moved.x - 1.6) < 1e-3);
  const rep = out.find((i) => i.id === "r")!;
  assert.equal(rep.repeater!.source!.length, 1);
  const after = sourceOnPage(rep)[0];
  assert.ok(Math.abs(after.x - before.x) < 1e-3 && Math.abs(after.y - before.y) < 1e-3);
  assert.equal(out.indexOf(moved), out.indexOf(rep) + 1, "placed just above the target");
});

test("the last repeated object cannot be taken out", () => {
  const list = [repeater()];
  assert.equal(takeOutOfRepeater(list, "r", "a", null, true, "n"), list);
});

test("repeaters are not dropped into repeaters", () => {
  const list = [repeater(), { ...repeater(), id: "r2" }];
  assert.equal(addToRepeater(list, "r", ["r2"]), list);
  assert.ok(firstCopyOrigin(list[0]).x === 1);
});

let n = 0;
const nid = () => `id${++n}`;

test("release puts back one plain object, or a group when there are several", () => {
  const one = releaseRepeater([repeater()], "r", "Group 1", nid);
  assert.equal(one.list.length, 1);
  assert.equal(one.list[0].type, "rect");
  assert.equal(one.list[0].groupId, undefined);
  assert.ok(Math.abs(one.list[0].x - 1) < 1e-3 && Math.abs(one.list[0].y - 1) < 1e-3);
  const two = addToRepeater([repeater(), box("b", 1.6, 1.0, 0.3, 0.3)], "r", ["b"]);
  const many = releaseRepeater(two, "r", "Group 7", nid);
  assert.equal(many.list.length, 2);
  assert.ok(many.list.every((i) => i.groupName === "Group 7" && i.groupId === many.list[0].groupId));
});

test("copies to layers: one shape repeated gives one group of copies, in the right places", () => {
  const out = copiesToLayers([repeater()], "r", (k) => (k ? `Repeat ${k}` : "Repeat"), nid);
  assert.equal(out.list.length, 4);
  assert.ok(out.list.every((i) => i.groupName === "Repeat" && i.groupId === out.list[0].groupId));
  const xs = out.list.map((i) => i.x);
  assert.ok(Math.abs(xs[0] - 1) < 1e-3 && Math.abs(xs[1] - 1.6) < 1e-3, "each copy is one width plus the gap further along");
});

test("copies to layers: several shapes repeated give one group per copy", () => {
  const two = addToRepeater([repeater(), box("b", 1.6, 1.0, 0.3, 0.3)], "r", ["b"]);
  const out = copiesToLayers(two, "r", (k) => `Repeat ${k}`, nid);
  assert.equal(out.list.length, 8);
  // a group of groups: one outer group around the whole pattern, and one inner group per copy
  assert.equal(new Set(out.list.map((i) => i.groupId)).size, 1);
  const inner = new Set(out.list.map((i) => i.inner?.[0].id));
  assert.equal(inner.size, 4);
  assert.deepEqual([...new Set(out.list.map((i) => i.inner?.[0].name))], ["Repeat 1", "Repeat 2", "Repeat 3", "Repeat 4"]);
  for (const g of inner) assert.equal(out.list.filter((i) => i.inner?.[0].id === g).length, 2, "no group of one");
});

test("around a circle, copies turn to face outward", () => {
  const ring = { ...repeater(), w: 3, h: 3, repeater: { ...repeater().repeater!, mode: "radial" as const, count: 4, inner: 0 } } as DesignItem;
  const out = copiesToLayers([ring], "r", () => "Repeat", nid);
  const turns = out.list.map((i) => Math.round(i.rotation ?? 0));
  assert.equal(new Set(turns).size, 4);
});
