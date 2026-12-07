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
