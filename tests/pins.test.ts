import test from "node:test";
import assert from "node:assert/strict";
import { PIN_SIZES, packCircles, pinWrap } from "../src/lib/pins";
import { maxBleed } from "../src/lib/bleed";
import { PIN_PRESETS } from "../src/templates/pins";

test("circles never overlap and stay inside the page margin", () => {
  for (const size of PIN_SIZES) {
    const list = packCircles(8.5, 11, size);
    assert.ok(list.length >= 1);
    const D = size.cut, c = (p: { x: number; y: number }) => ({ x: p.x - pinWrap(size) + D / 2, y: p.y - pinWrap(size) + D / 2 });
    for (const p of list) { const m = c(p); assert.ok(m.x - D / 2 >= 0.25 - 1e-6 && m.x + D / 2 <= 8.25 + 1e-6 && m.y - D / 2 >= 0.25 - 1e-6 && m.y + D / 2 <= 10.75 + 1e-6); }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = c(list[i]), b = c(list[j]);
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= D - 1e-6);
    }
  }
});

test("the common sizes fit the expected number on a letter page", () => {
  const counts = Object.fromEntries(PIN_SIZES.map((s) => [s.face, packCircles(8.5, 11, s).length]));
  assert.equal(counts[2.25] >= 6, true);
  assert.equal(counts[1] >= 30, true);
});

test("the bleed of a round template is judged by circle distance", () => {
  for (const p of PIN_PRESETS) {
    const t = p.project.template;
    const max = maxBleed(p.project.sheet, t.width, t.height, true);
    assert.ok(max + 1e-6 >= (t.bleed?.amount ?? 0), `${p.name} bleed ${t.bleed?.amount} fits (max ${max})`);
  }
});

import { mmOf, pinSizeText } from "../src/lib/pins";
test("button sizes are named in inches and millimeters", () => {
  assert.deepEqual(PIN_SIZES.map((s) => s.mm), [25, 32, 37, 58, 75]);
  assert.equal(pinSizeText(PIN_SIZES[3]), "2¼″ (58 mm)");
  assert.equal(mmOf(3), 76);
  assert.ok(PIN_PRESETS.every((p) => /mm\)/.test(p.name) && /mm/.test(p.description)));
});
