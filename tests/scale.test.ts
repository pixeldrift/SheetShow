import test from "node:test";
import assert from "node:assert/strict";
import { scaleDoc, scaleItem } from "../src/lib/scale.ts";

test("every length on an object scales, and ratios stay put", () => {
  const a = scaleItem({ id: "a", type: "text", x: 1, y: 2, w: 3, h: 0.5, fontSize: 12, strokeWidth: 2, radius: 8, radiusUnit: "px", padding: 0.1, shadow: { x: 2, y: 2, blur: 4, color: "#000", opacity: 0.3 }, letterSpacing: 50, lineHeight: 1.2 } as never, 2) as Record<string, unknown>;
  assert.deepEqual([a.x, a.y, a.w, a.h, a.fontSize, a.strokeWidth, a.radius, a.padding], [2, 4, 6, 1, 24, 4, 16, 0.2]);
  assert.deepEqual(a.shadow, { x: 4, y: 4, blur: 8, color: "#000", opacity: 0.3 });
  assert.equal(a.letterSpacing, 50);
  assert.equal(a.lineHeight, 1.2);
});

test("percent corners are left alone and a repeater scales with its own objects", () => {
  assert.equal((scaleItem({ radius: 50, radiusUnit: "pct", w: 1 } as never, 3) as { radius: number }).radius, 50);
  const r = scaleItem({ type: "repeater", repeater: { count: 4, inner: 0.5, gap: 0.1, source: [{ id: "s", x: 0, y: 0, w: 1, h: 1, fontSize: 10 }] } } as never, 2) as { repeater: { inner: number; gap: number; source: { w: number; fontSize: number }[] } };
  assert.deepEqual([r.repeater.inner, r.repeater.gap, r.repeater.source[0].w, r.repeater.source[0].fontSize], [1, 0.2, 2, 20]);
});

test("the document scales its template, margins, every template and hand edits", () => {
  const d = { items: { a: [{ id: "i", type: "rect", x: 0.5, y: 0.5, w: 1, h: 1 }] }, variants: [], rules: [], template: { width: 3.5, height: 2, margins: { top: 0.1, right: 0.1, bottom: 0.1, left: 0.1 }, cornerRadius: 0.1 }, sheets: {}, pages: [], plan: { group: 0, steps: [] }, records: [], fileName: "", overrides: { r1: { items: { i: { x: 1, fontSize: 10 } } } } };
  const s = scaleDoc(d as never, 2);
  assert.deepEqual([s.template.width, s.template.height, s.template.margins!.top, s.template.cornerRadius], [7, 4, 0.2, 0.2]);
  assert.equal(s.items.a[0].w, 2);
  assert.deepEqual(s.overrides.r1.items.i, { x: 2, fontSize: 20 });
  assert.equal(scaleDoc(d as never, 1), d);
});
