import test from "node:test";
import assert from "node:assert/strict";
import { BUILT_IN_PRESETS } from "../src/templates/presets";
import { PAPER_PRESETS } from "../src/templates/paper";
import { PIN_PRESETS } from "../src/templates/pins";

const TEMPLATE_PRESETS = [...BUILT_IN_PRESETS, ...PAPER_PRESETS, ...PIN_PRESETS];

test("every template is well formed", () => {
  const ids = new Set<string>();
  for (const { id, project: p } of TEMPLATE_PRESETS) {
    assert.ok(!ids.has(id), `duplicate id ${id}`); ids.add(id);
    if (p.variants?.length) assert.deepEqual(p.variants[0].items, p.items, `${id}: first template is the main items`);
    const variantIds = new Set(p.variants?.map((v) => v.id));
    for (const page of p.pages ?? []) for (const c of page.sheet.placements ?? []) if (c.variantId) assert.ok(variantIds.has(c.variantId), `${id}: unknown template ${c.variantId}`);
    for (const c of p.sheet.placements ?? []) if (c.variantId) assert.ok(variantIds.has(c.variantId), `${id}: unknown template ${c.variantId}`);
    const pageIds = new Set((p.pages ?? []).map((x) => x.id));
    for (const step of p.plan?.steps ?? []) assert.ok(pageIds.has(step.pageId), `${id}: plan page ${step.pageId}`);
    for (const r of p.rules ?? []) assert.ok(variantIds.has(r.variantId), `${id}: rule template`);
    const itemIds = (items: { id: string }[]) => assert.equal(new Set(items.map((i) => i.id)).size, items.length, `${id}: duplicate item ids`);
    itemIds(p.items); p.variants?.forEach((v) => itemIds(v.items));
  }
});

test("place cards turn the top panel upside down, transfers are mirrored", () => {
  const tent = TEMPLATE_PRESETS.find((t) => t.id === "place-card")!.project;
  assert.ok(tent.sheet.placements!.some((c) => c.rotation === 180) && tent.sheet.placements!.some((c) => !c.rotation));
  const shirt = TEMPLATE_PRESETS.find((t) => t.id === "iron-on-transfer")!.project;
  assert.ok(shirt.sheet.placements!.every((c) => c.mirror));
});
