import test from "node:test";
import assert from "node:assert/strict";
import { folderOf, picturesIn, subfolders, trail, treeRows } from "../src/lib/folders.ts";

const a = (path: string) => ({ id: path, name: path.split("/").pop()!, path, width: 1, height: 1, bytes: 1 });
const assets = [a("logo.png"), a("Staff/ann.png"), a("Staff/bo.png"), a("Staff/Interns/cy.png"), a("Events/gala.png")];

test("folders are read from picture paths", () => {
  assert.equal(folderOf("Staff/Interns/cy.png"), "Staff/Interns");
  assert.deepEqual(subfolders(assets, "").map((f) => [f.name, f.count]), [["Events", 1], ["Staff", 3]]);
  assert.deepEqual(subfolders(assets, "Staff").map((f) => f.path), ["Staff/Interns"]);
  assert.deepEqual(picturesIn(assets, "Staff").map((p) => p.name), ["ann.png", "bo.png"]);
  assert.deepEqual(trail("Staff/Interns").map((t) => t.path), ["Staff", "Staff/Interns"]);
});

test("the tree lists open folders' contents under them", () => {
  const closed = treeRows(assets, new Set());
  assert.deepEqual(closed.map((r) => (r.kind === "folder" ? r.name : r.asset.name)), ["Events", "Staff", "logo.png"]);
  const open = treeRows(assets, new Set(["Staff"]));
  assert.deepEqual(open.map((r) => `${r.depth}${r.kind === "folder" ? r.name : r.asset.name}`), ["0Events", "0Staff", "1Interns", "1ann.png", "1bo.png", "0logo.png"]);
});

test("folders you made show up before they hold anything", () => {
  assert.deepEqual(subfolders(assets, "", ["Archive/2024"]).map((f) => [f.name, f.count]), [["Archive", 0], ["Events", 1], ["Staff", 3]]);
  assert.deepEqual(subfolders(assets, "Archive", ["Archive/2024"]).map((f) => f.path), ["Archive/2024"]);
});
