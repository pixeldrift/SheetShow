import { test } from "node:test";
import assert from "node:assert/strict";
import { docFromProject } from "../src/lib/document";
import { nextPageName, withBackSide, withoutPage, withPage, withPageName, withPaperSize } from "../src/lib/pages";

const base = () => docFromProject(null);

test("page names count up", () => {
  assert.equal(nextPageName(["Page 1"], "Page"), "Page 2");
  assert.equal(nextPageName(["Page 2", "Page 3"], "Page"), "Page 4");
});
test("adding a page puts it in the print plan; the first page cannot be deleted", () => {
  const d = base();
  const added = withPage(d, { id: "x", name: "Two", from: d.sheets[d.pages[0].id] });
  assert.equal(added.pages.length, 2);
  assert.equal(added.plan.steps.length, 2);
  assert.equal(withoutPage(added, "x").pages.length, 1);
  assert.equal(withoutPage(added, d.pages[0].id), added);
  assert.equal(withPage(d, { id: "y", name: "Idle", from: d.sheets[d.pages[0].id], step: false }).plan, d.plan);
});
test("every page shares one paper size", () => {
  const d = withPage(base(), { id: "x", name: "Two", from: base().sheets.p1 });
  const sized = withPaperSize(d, 8.27, 11.69);
  assert.ok(Object.values(sized.sheets).every((s) => s.pageWidth === 8.27 && s.pageHeight === 11.69));
});
test("a back side mirrors the cards and prints right after its front", () => {
  const d = base();
  const front = d.pages[0].id;
  const withBack = withBackSide(d, front, "back1");
  const back = withBack.sheets.back1;
  assert.ok(back.placements && back.placements.length > 0);
  assert.deepEqual(withBack.plan.steps.map((s) => s.pageId), [front, "back1"]);
  assert.equal(withBack.pages[1].name, `${d.pages[0].name} (back)`);
  assert.equal(withPageName(withBack, "back1", "Reverse").pages[1].name, "Reverse");
});
