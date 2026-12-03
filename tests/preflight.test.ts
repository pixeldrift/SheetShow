import { test } from "node:test";
import assert from "node:assert/strict";
import { preflight, preflightQuestion } from "../src/lib/preflight";
import type { DesignItem, RecordRow } from "../src/types";

const picture = { id: "p", type: "image", x: 0, y: 0, w: 1, h: 1, imageSource: { mode: "column", column: "photo" } } as unknown as DesignItem;
const records = [{ __id: "1", photo: "a.jpg" }, { __id: "2", photo: "b.jpg" }] as RecordRow[];
const meta = (i: number) => ({ recordNumber: i + 1, pageNumber: 1, recordCount: 2, pageCount: 1 });

test("pictures that match nothing are counted", async () => {
  const none = { resolve: () => ({ kind: "none", alternates: [] }) } as never;
  const problems = await preflight({ indices: [0, 1], records, itemsFor: () => [picture], metaFor: meta, card: { w: 300, h: 200 }, resolver: none });
  assert.deepEqual(problems, ["2 pictures have no match"]);
  assert.match(preflightQuestion(problems), /2 pictures have no match/);
});
test("a clean run reports nothing", async () => {
  const found = { resolve: () => ({ kind: "library", asset: { id: "x" }, alternates: [] }) } as never;
  assert.deepEqual(await preflight({ indices: [0], records, itemsFor: () => [picture], metaFor: meta, card: { w: 300, h: 200 }, resolver: found }), []);
});
