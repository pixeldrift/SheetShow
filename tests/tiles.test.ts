import test from "node:test";
import assert from "node:assert/strict";
import { tileGrid, tileWindow } from "../src/lib/tiles.ts";
import { buildSequence } from "../src/lib/packet.ts";

const letter = { pageWidth: 8.5, pageHeight: 11, marginX: 0.25, marginY: 0.25, tile: { overlap: 0.5 } };

test("a design that fits one page is one tile", () => {
  assert.equal(tileGrid(letter, 7, 10).count, 1);
});

test("tiles cover the whole design with the overlap between neighbors", () => {
  const g = tileGrid(letter, 24, 24); // area 8 x 10.5, steps 7.5 x 10
  assert.equal(g.cols, Math.ceil((24 - 8) / 7.5) + 1);
  assert.equal(g.rows, Math.ceil((24 - 10.5) / 10) + 1);
  const last = tileWindow(letter, 24, 24, g.count - 1);
  assert.ok(Math.abs(last.x + last.w - 24) < 1e-6 && Math.abs(last.y + last.h - 24) < 1e-6);
  const second = tileWindow(letter, 24, 24, 1);
  assert.equal(second.col, 1);
  assert.equal(second.x, 7.5);
});

test("a tiled page prints every tile for each record", () => {
  const sheets = { a: { ...letter, columns: 1, rows: 1, gapX: 0, gapY: 0, repeatMode: "next" as const, cropMarks: false } };
  const seq = buildSequence({ group: 0, steps: [{ id: "s", pageId: "a" }] }, sheets, 17, 8, 2);
  const per = tileGrid(letter, 17, 8).count;
  assert.equal(seq.length, per * 2);
  assert.deepEqual(seq.slice(0, per).map((s) => [s.base, s.tile]), Array.from({ length: per }, (_, t) => [0, t]));
});
