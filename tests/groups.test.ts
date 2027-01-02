import test from "node:test";
import assert from "node:assert/strict";
import { groupItems, ungroupItems, pathOf, renameGroup, cloneItems, moveLayerTo, leafOf, childGroupOf, dissolveSingletons } from "../src/lib/groups.ts";
import type { DesignItem } from "../src/types.ts";

const box = (id: string, extra: Partial<DesignItem> = {}): DesignItem => ({ id, type: "rect", x: 0, y: 0, w: 1, h: 1, visible: true, ...extra } as DesignItem);
const names = (list: DesignItem[]) => list.map((i) => `${i.id}:${pathOf(i).map((g) => g.name).join(">")}`);

test("grouping two groups makes a group of groups", () => {
  let list = [box("a"), box("b"), box("c"), box("d")];
  list = groupItems(list, ["a", "b"], "One");
  list = groupItems(list, ["c", "d"], "Two");
  list = groupItems(list, ["a", "b", "c", "d"], "All");
  assert.deepEqual(names(list), ["a:All>One", "b:All>One", "c:All>Two", "d:All>Two"]);
  assert.equal(list[0].groupName, "All");
  assert.equal(list[0].inner?.[0].name, "One");
});

test("grouping a group with a loose object keeps the inner group", () => {
  let list = [box("a"), box("b"), box("c")];
  list = groupItems(list, ["a", "b"], "Pair");
  list = groupItems(list, ["a", "b", "c"], "Trio");
  assert.deepEqual(names(list), ["a:Trio>Pair", "b:Trio>Pair", "c:Trio"]);
});

test("grouping some objects inside a group nests a group there, and grouping a whole group again does nothing", () => {
  let list = [box("a"), box("b"), box("c")];
  list = groupItems(list, ["a", "b", "c"], "Outer");
  const nested = groupItems(list, ["a", "b"], "Inner");
  assert.deepEqual(names(nested), ["a:Outer>Inner", "b:Outer>Inner", "c:Outer"]);
  assert.equal(groupItems(list, ["a", "b", "c"], "Again"), list);
});

test("ungroup takes away the outermost group that is completely selected", () => {
  let list = [box("a"), box("b"), box("c"), box("d")];
  list = groupItems(list, ["a", "b"], "One");
  list = groupItems(list, ["c", "d"], "Two");
  list = groupItems(list, ["a", "b", "c", "d"], "All");
  const once = ungroupItems(list, ["a", "b", "c", "d"]);
  assert.deepEqual(names(once), ["a:One", "b:One", "c:Two", "d:Two"]);
  assert.deepEqual(names(ungroupItems(once, ["a", "b"])), ["a:", "b:", "c:Two", "d:Two"]);
  // picking only one inner group inside the outer one ungroups that one
  assert.deepEqual(names(ungroupItems(list, ["a", "b"])), ["a:All", "b:All", "c:All>Two", "d:All>Two"]);
});

test("a group left with one member disappears, at any level", () => {
  let list = [box("a"), box("b"), box("c")];
  list = groupItems(list, ["a", "b"], "Pair");
  list = groupItems(list, ["a", "b", "c"], "Trio");
  const without = dissolveSingletons(list.filter((i) => i.id !== "b"));
  assert.deepEqual(names(without), ["a:Trio", "c:Trio"]);
});

test("renaming and cloning reach every level", () => {
  let list = [box("a"), box("b"), box("c")];
  list = groupItems(list, ["a", "b"], "Pair");
  list = groupItems(list, ["a", "b", "c"], "Trio");
  const inner = list[0].inner![0].id;
  assert.deepEqual(names(renameGroup(list, inner, "Twins")), ["a:Trio>Twins", "b:Trio>Twins", "c:Trio"]);
  const copy = cloneItems(list, 1, 1);
  assert.notEqual(copy[0].groupId, list[0].groupId);
  assert.notEqual(copy[0].inner![0].id, inner);
  assert.equal(copy[0].inner![0].id, copy[1].inner![0].id, "members of a copied group still share it");
});

test("objects reorder among the others in their innermost group only", () => {
  let list = [box("a"), box("b"), box("c"), box("d")];
  list = groupItems(list, ["a", "b"], "Pair");
  list = groupItems(list, ["a", "b", "c"], "Trio");
  assert.equal(leafOf(list[0]), list[0].inner![0].id);
  assert.equal(moveLayerTo(list, "a", "c", true, false), list, "a cannot jump out of its pair to sit beside c");
  const swapped = moveLayerTo(list, "a", "b", true, false);
  assert.deepEqual(swapped.map((i) => i.id), ["b", "a", "c", "d"]);
});

test("childGroupOf names the next group down", () => {
  let list = [box("a"), box("b"), box("c")];
  list = groupItems(list, ["a", "b"], "Pair");
  list = groupItems(list, ["a", "b", "c"], "Trio");
  const trio = list[0].groupId!;
  assert.equal(childGroupOf(list[0])?.name, "Trio");
  assert.equal(childGroupOf(list[0], trio)?.name, "Pair");
  assert.equal(childGroupOf(list[2], trio), undefined);
});
