import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CardPreview, resolveRecord, loadDocument } from "../src/engine";

const meta = { recordNumber: 1, pageNumber: 1, recordCount: 2, pageCount: 1 };

test("a host can draw a record's card with no editor", () => {
  const doc = loadDocument(null);
  const source = { items: doc.items, variants: doc.variants, rules: doc.rules, overrides: doc.overrides };
  const record = doc.records[0];
  const { items } = resolveRecord(source, record, 0, meta);
  const html = renderToStaticMarkup(createElement(CardPreview, { items, record, meta, width: doc.template.width, height: doc.template.height }));
  assert.match(html, /^<svg/);
  assert.ok(!/hover-outline|override-handle|data-item-id="[^"]*"[^>]*cursor/.test(html), "no editing marks");
});
test("a record's override changes what it draws and no other record's", () => {
  const doc = loadDocument(null);
  const textItem = doc.items[doc.variants[0].id].find((i) => i.type === "text" && i.text)!;
  const [r1, r2] = doc.records;
  const source = { items: doc.items, variants: doc.variants, rules: doc.rules, overrides: { [r1.__id]: { items: { [textItem.id]: { field: null, text: "OVERRIDDEN" } } } } };
  const draw = (r: typeof r1, i: number) => renderToStaticMarkup(createElement(CardPreview, { items: resolveRecord(source, r, i, meta).items, record: r, meta, width: 3.5, height: 2 }));
  assert.match(draw(r1, 0), /OVERRIDDEN/);
  assert.doesNotMatch(draw(r2, 1), /OVERRIDDEN/);
});

import { SheetView, PrintRun, buildSequence } from "../src/engine";
import { placementsOf } from "../src/lib/placements";

test("a sheet draws every card at its place, with crop marks and the printer offset", () => {
  const doc = loadDocument(null);
  const sheet = { ...Object.values(doc.sheets)[0], cropMarks: true };
  const source = { items: doc.items, variants: doc.variants, rules: doc.rules, overrides: doc.overrides };
  const instanceFor = (r: (typeof doc.records)[number], i: number, slot: number) => resolveRecord(source, r, i, meta, slot);
  const props = { sheet, templateWidth: doc.template.width, templateHeight: doc.template.height, records: doc.records, instanceFor, base: 0, limit: doc.records.length, pageNumber: 1, pageCount: 1 };
  const html = renderToStaticMarkup(createElement(SheetView, props));
  const cards = placementsOf(sheet, doc.template.width, doc.template.height).length;
  assert.equal((html.match(/class="layout-slot"/g) ?? []).length, cards);
  assert.match(html, /crop-marks/);
  const moved = renderToStaticMarkup(createElement(SheetView, { ...props, offset: { x: 0.1, y: 0 } }));
  assert.notEqual(moved, html, "the offset moves everything");
  assert.ok(!/arrangeable|slot-number|slot-badge/.test(html), "no editor marks");
});
test("a print run has one page per sheet, each with its own paper size rule", () => {
  const doc = loadDocument(null);
  const source = { items: doc.items, variants: doc.variants, rules: doc.rules, overrides: doc.overrides };
  const sequence = buildSequence(doc.plan, doc.sheets, doc.template.width, doc.template.height, doc.records.length);
  const html = renderToStaticMarkup(createElement(PrintRun, {
    offset: { x: 0, y: 0 }, sheets: doc.sheets, sequence, firstPageId: doc.pages[0].id, records: doc.records, templateWidth: doc.template.width, templateHeight: doc.template.height,
    instanceFor: (r: (typeof doc.records)[number], i: number, slot: number) => resolveRecord(source, r, i, meta, slot),
  }));
  assert.equal((html.match(/class="print-page"/g) ?? []).length, sequence.length);
  assert.match(html, /@page p-/);
});

test("text on a curve keeps its colored parts and runs along a circle path", () => {
  const item = { id: "c", type: "text" as const, x: 0, y: 0, w: 2, h: 2, text: "RED BLUE", fontSize: 12, color: "#000000", curve: { start: 0 }, align: "center" as const, visible: true,
    runs: [{ from: 0, to: 3, style: { color: "#ff0000" } }, { from: 4, to: 8, style: { color: "#0000ff" } }] };
  const html = renderToStaticMarkup(createElement(CardPreview, { items: [item], record: {}, meta, width: 2, height: 2 }));
  assert.match(html, /<textPath/);
  assert.match(html, /fill="#ff0000"[^>]*>RED/);
  assert.match(html, /fill="#0000ff"[^>]*>BLUE/);
});
