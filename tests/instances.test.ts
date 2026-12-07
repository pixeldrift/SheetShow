import { test } from "node:test";
import assert from "node:assert/strict";
import { withoutPaused } from "../src/lib/document";
import { overriddenObjectIds, overriddenRecords, pictureTargetIn, changeOverride, diffToPatches, withItemPatch } from "../src/lib/instances";
import type { DesignItem } from "../src/types";

const t = (id: string, extra: Partial<DesignItem> = {}) => ({ id, type: "text", x: 0, y: 0, w: 1, h: 1, text: "a", ...extra }) as DesignItem;

test("a record's edits are kept per object and removed when empty", () => {
  let map = changeOverride({}, "r1", (o) => withItemPatch(o, "a", { text: "Hi" }));
  assert.deepEqual(map, { r1: { items: { a: { text: "Hi" } } } });
  map = changeOverride(map, "r1", () => null);
  assert.deepEqual(map, {}, "no edits left means no entry");
});
test("an override paused in an older file is dropped when it opens", () => {
  const kept = withoutPaused({ a: { items: { x: { text: "1" } } }, b: { off: true, items: { x: { text: "2" } } } });
  assert.deepEqual(Object.keys(kept), ["a"]);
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

test("overridden records and objects ignore what is gone from the data or template", () => {
  const records = [{ __id: "r1", n: "Ann" }, { __id: "r2", n: "Bo" }];
  const overrides = { r1: { items: { a: { text: "x" }, gone: { text: "y" } } }, r9: { items: { a: { text: "z" } } } };
  assert.deepEqual(overriddenRecords(overrides, records, (r) => String(r.n)), [{ recordId: "r1", label: "Ann" }]);
  assert.deepEqual(overriddenObjectIds(overrides.r1, [t("a")]), ["a"]);
  assert.deepEqual(overriddenObjectIds(undefined, [t("a")]), []);
});
test("a dropped picture goes to the box it landed on, or to the only visible picture", () => {
  const img = (id: string, extra = {}) => ({ ...t(id), type: "image" as const, ...extra });
  assert.equal(pictureTargetIn([img("p1"), img("p2")], "p2")?.id, "p2");
  assert.equal(pictureTargetIn([img("p1"), t("a")], null)?.id, "p1");
  assert.equal(pictureTargetIn([img("p1"), img("p2")], null), null, "two pictures is ambiguous");
  assert.equal(pictureTargetIn([img("p1"), img("p2", { visible: false })], null)?.id, "p1");
});
