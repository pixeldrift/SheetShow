import { test } from "node:test";
import assert from "node:assert/strict";
import { changeOverride, diffToPatches, withItemPatch, withOffToggled, withoutItemEdit } from "../src/lib/instances";
import type { DesignItem } from "../src/types";

const t = (id: string, extra: Partial<DesignItem> = {}) => ({ id, type: "text", x: 0, y: 0, w: 1, h: 1, text: "a", ...extra }) as DesignItem;

test("a record's edits are kept per object and removed when empty", () => {
  let map = changeOverride({}, "r1", (o) => withItemPatch(o, "a", { text: "Hi" }));
  assert.deepEqual(map, { r1: { items: { a: { text: "Hi" } } } });
  map = changeOverride(map, "r1", (o) => withoutItemEdit(o, "a"));
  assert.deepEqual(map, {}, "no edits left means no entry");
});
test("editing while off turns the edits back on; off can be toggled", () => {
  const off = withOffToggled({ items: { a: { text: "x" } } });
  assert.equal(off.off, true);
  assert.equal(withItemPatch(off, "a", { text: "y" }).off, undefined);
  assert.equal(withOffToggled(off).off, undefined);
});
test("template edits become per-object patches", () => {
  const base = [t("a"), t("b")];
  const next = [t("a", { text: "Changed" }), t("b", { color: undefined })];
  const { patches, structural } = diffToPatches(base, next);
  assert.equal(structural, false);
  assert.deepEqual(patches, [{ id: "a", patch: { text: "Changed" } }]);
});
test("a removed key becomes null so the template value returns", () => {
  const { patches } = diffToPatches([t("a", { color: "#000" })], [t("a")]);
  assert.deepEqual(patches, [{ id: "a", patch: { color: null } }]);
});
test("adding, deleting or grouping cannot be kept for one record", () => {
  assert.equal(diffToPatches([t("a")], [t("a"), t("b")]).structural, true);
  assert.equal(diffToPatches([t("a")], []).structural, true);
  const grouped = diffToPatches([t("a")], [t("a", { groupId: "g" })]);
  assert.equal(grouped.structural, true);
  assert.deepEqual(grouped.patches, []);
});
