import { test } from "node:test";
import assert from "node:assert/strict";
import { docFromProject, projectFromDoc } from "../src/lib/document";

test("a document survives being saved and opened again", () => {
  const doc = docFromProject(null);
  const project = projectFromDoc(doc, { name: "Test", fonts: [] });
  const again = docFromProject(project);
  assert.deepEqual(again, doc);
  assert.equal(project.items, doc.items[doc.variants[0].id], "older single-template field stays filled in");
});
test("older projects without pages or variants still open", () => {
  const base = projectFromDoc(docFromProject(null), { name: "Old", fonts: [] });
  const old = { ...base, pages: undefined, variants: undefined, plan: undefined, rules: undefined, overrides: undefined };
  const doc = docFromProject(old);
  assert.equal(doc.pages.length, 1);
  assert.equal(doc.variants.length, 1);
  assert.deepEqual(doc.rules, []);
});
