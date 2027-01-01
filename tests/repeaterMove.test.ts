import test from "node:test";
import assert from "node:assert/strict";
import { addToRepeater, takeOutOfRepeater, sourceOnPage, firstCopyOrigin } from "../src/lib/repeater.ts";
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
