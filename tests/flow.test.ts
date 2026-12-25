import test from "node:test";
import assert from "node:assert/strict";
import { fitTemplate, flowStacks, stackRows } from "../src/lib/flow.ts";

const meta = { recordNumber: 1, pageNumber: 1, recordCount: 3, pageCount: 1 };
const text = (id: string, y: number, h: number, field?: string, extra = {}) => ({ id, type: "text", x: 0, y, w: 3, h, field, text: field ? undefined : id, groupId: "g", stack: { dir: "down" }, ...extra }) as never;
const ctx = (record: Record<string, string>) => ({ record: record as never, meta, extent: (i: { w: number; h: number }) => ({ w: i.w, h: i.h }) });

test("objects side by side are one row", () => {
  const rows = stackRows([text("a", 0, 0.5), { ...(text("b", 0.1, 0.3) as object), x: 3 } as never, text("c", 0.8, 0.5)], "down");
  assert.deepEqual(rows.map((r) => r.map((i: { id: string }) => i.id)), [["a", "b"], ["c"]]);
});

test("a row with every linked object blank disappears and the rows below move up", () => {
  const items = [text("name", 0, 0.5, "name"), text("notes", 0.6, 0.5, "notes"), text("line", 1.2, 0.1, undefined)];
  const full = flowStacks(items, ctx({ name: "Milk", notes: "Contains lactose" })) as { id: string; y: number; visible?: boolean }[];
  assert.deepEqual(full.map((i) => i.y), [0, 0.6, 1.2]);
  const empty = flowStacks(items, ctx({ name: "Milk", notes: "" })) as { id: string; y: number; visible?: boolean }[];
  assert.equal(empty[1].visible, false);
  assert.equal(empty[2].y, 0.6); // the line closes up, keeping the 0.1 designed gap before it
  assert.equal(empty[2].visible, undefined);
});

test("a label row with no linked objects stays; a static label next to a blank field goes with it", () => {
  const label = { ...(text("label", 0.6, 0.5) as object), w: 1 } as never;
  const value = { ...(text("value", 0.6, 0.5, "notes") as object), x: 1 } as never;
  const out = flowStacks([text("name", 0, 0.5, "name"), label, value], ctx({ name: "x", notes: "" })) as { id: string; visible?: boolean }[];
  assert.equal(out.find((i) => i.id === "label")!.visible, false);
});

test("growing keeps the margin below the last object, respects the minimum, and the anchor decides which edge stays", () => {
  const items = [text("name", 0.1, 0.5, "name"), text("notes", 0.7, 0.5, "notes")];
  const base = { width: 3, height: 1.5 }; // designed content ends at 1.2, so 0.3 of margin
  const grown = fitTemplate(items, { ...base, grow: { axis: "height", min: 0.5 } }, ctx({ name: "a", notes: "" }));
  assert.equal(grown.height, 0.9); // 0.1 + 0.5 + 0.3
  const tiny = fitTemplate(items, { ...base, grow: { axis: "height", min: 2 } }, ctx({ name: "a", notes: "" }));
  assert.equal(tiny.height, 2);
  const bottom = fitTemplate(items, { ...base, grow: { axis: "height", anchor: "end", min: 0.5 } }, ctx({ name: "a", notes: "" }));
  assert.equal(bottom.height, 0.9);
  assert.equal((bottom.items[0] as { y: number }).y, 0.1 + (0.9 - 1.5)); // everything rides up with the bottom edge
});

test("text that grows pushes the rows below it down", () => {
  const items = [text("note", 0, 0.5, "note"), text("line", 0.6, 0.1)];
  const tall = { record: { note: "long" } as never, meta, extent: (i: { id: string; w: number; h: number }) => ({ w: i.w, h: i.id === "note" ? 1.25 : i.h }) };
  const out = flowStacks(items, tall) as { y: number }[];
  assert.equal(out[1].y, 1.35); // 1.25 tall plus the 0.1 designed gap
});

import { gridPlacements } from "../src/lib/placements.ts";
test("column-first fill numbers the cards down each column", () => {
  const sheet = { pageWidth: 8.5, pageHeight: 11, columns: 2, rows: 3, gapX: 0, gapY: 0, marginX: 0, marginY: 0, repeatMode: "next", cropMarks: false } as never;
  const across = gridPlacements(sheet, 2, 2).map((p) => p.number);
  const down = gridPlacements({ ...(sheet as object), fillOrder: "columns" } as never, 2, 2).map((p) => p.number);
  assert.deepEqual(across, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(down, [1, 4, 2, 5, 3, 6]); // slots are row by row; numbers run down each column
});

import { fitGrid } from "../src/lib/placements.ts";
test("auto layout fits as many cards as the page holds", () => {
  const page = { pageWidth: 8.5, pageHeight: 11, marginX: 0.25, marginY: 0.5, gapX: 0.2, gapY: 0 };
  assert.deepEqual(fitGrid(page, 3.5, 2), { columns: 2, rows: 5 });
  assert.deepEqual(fitGrid(page, 20, 20), { columns: 1, rows: 1 });
});

import { spreadGap } from "../src/lib/placements.ts";
test("auto gaps spread the cards evenly between the margins", () => {
  assert.equal(spreadGap(8, 3.5, 2), 1);
  assert.equal(spreadGap(8, 3.5, 1), 0);
  assert.equal(spreadGap(7, 3.5, 3), 0); // never negative
});

import { flowPack } from "../src/lib/placements.ts";
const sq = (w: number, ...hs: number[]) => hs.map((h) => ({ w, h }));
test("flow packs cards of different heights down the columns and onto new sheets", () => {
  const page = { pageWidth: 8, pageHeight: 10, columns: 2, marginX: 0, marginY: 0, gapX: 0, gapY: 0, fillOrder: undefined };
  const out = flowPack(sq(3, 4, 4, 4, 6, 3, 3, 3), page);
  // column 1: 4+4 (a third 4 would pass 10); column 2: 4+6; the next sheet starts with 3, 3, 3
  assert.deepEqual(out.map((s) => s.count), [4, 3]);
  assert.deepEqual(out[0].cards.map((c) => [c.x, c.y]), [[0, 0], [0, 4], [3, 0], [3, 4]]);
  assert.deepEqual(out[0].cards.map((c) => c.number), [1, 2, 3, 4]);
});
test("flow across the rows makes each row as tall as its tallest card", () => {
  const page = { pageWidth: 8, pageHeight: 10, columns: 3, marginX: 0, marginY: 0, gapX: 0, gapY: 0, fillOrder: "rows" as const };
  const rows = flowPack(sq(3, 2, 5, 3), { ...page, columns: 2 });
  assert.deepEqual(rows[0].cards.map((c) => [c.x, c.y]), [[0, 0], [3, 0], [0, 5]]);
});
test("flow across the rows wraps by each card's own width", () => {
  const page = { pageWidth: 10, pageHeight: 10, columns: 9, marginX: 0, marginY: 0, gapX: 0, gapY: 0, fillOrder: "rows" as const };
  const rows = flowPack([{ w: 4, h: 2 }, { w: 5, h: 3 }, { w: 3, h: 2 }], page);
  assert.deepEqual(rows[0].cards.map((c) => [c.x, c.y]), [[0, 0], [4, 0], [0, 3]]); // 4 + 5 fit; the 3 would pass 10
});
