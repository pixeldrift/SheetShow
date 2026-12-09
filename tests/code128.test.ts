import test from "node:test";
import assert from "node:assert/strict";
import { PATTERN_TABLE, code128Symbols, code128Widths, code128Problem, widthsTotal } from "../src/lib/code128";

test("pattern table is well formed", () => {
  assert.equal(PATTERN_TABLE.length, 106);
  assert.equal(new Set(PATTERN_TABLE).size, 106);
  for (const p of PATTERN_TABLE) { assert.equal(p.length, 6); assert.equal([...p].reduce((a, c) => a + Number(c), 0), 11); }
});

test("symbols and check digit", () => {
  // Start B, "A" = 33, check = (104 + 33) % 103 = 34
  assert.deepEqual(code128Symbols("A"), [104, 33, 34]);
  // Digits only: Start C, 12, 34, check = (105 + 12 + 68) % 103 = 82
  assert.deepEqual(code128Symbols("1234"), [105, 12, 34, 82]);
  assert.equal(code128Symbols("é"), null);
  assert.match(code128Problem("é")!, /can’t hold/);
});

test("total width", () => {
  const w = code128Widths("A")!;
  assert.equal(widthsTotal(w), 11 * 3 + 13); // start + data + check + stop
});
