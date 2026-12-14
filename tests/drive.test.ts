import test from "node:test";
import assert from "node:assert/strict";
import { escapeQuery, multipartBody } from "../src/lib/drive.ts";

test("names with quotes and backslashes are escaped for a Drive search", () => {
  assert.equal(escapeQuery("Bob's board.sheetshow"), "Bob\\'s board.sheetshow");
  assert.equal(escapeQuery("a\\b"), "a\\\\b");
});

test("a multipart upload carries the name and the file bytes", async () => {
  const body = multipartBody({ name: "x.sheetshow" }, new Blob(["HELLO"], { type: "application/octet-stream" }), "B");
  const text = await body.text();
  assert.ok(text.startsWith("--B\r\nContent-Type: application/json"));
  assert.ok(text.includes('{"name":"x.sheetshow"}'));
  assert.ok(text.includes("\r\n\r\nHELLO\r\n--B--"));
});

import { parseDriveLink } from "../src/lib/drive.ts";

test("Drive addresses are recognized as files or folders", () => {
  const id = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";
  assert.deepEqual(parseDriveLink(`https://drive.google.com/file/d/${id}/view?usp=sharing`), { kind: "file", id });
  assert.deepEqual(parseDriveLink(`https://drive.google.com/open?id=${id}`), { kind: "file", id });
  assert.deepEqual(parseDriveLink(`https://drive.google.com/drive/folders/${id}?usp=sharing`), { kind: "folder", id });
  assert.deepEqual(parseDriveLink(`https://drive.google.com/drive/u/0/folders/${id}`), { kind: "folder", id });
  assert.deepEqual(parseDriveLink(id), { kind: "file", id });
  assert.equal(parseDriveLink("hello"), null);
});
