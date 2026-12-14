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
