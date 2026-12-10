import { test } from "node:test";
import assert from "node:assert/strict";
import { codeString } from "../src/lib/codeContent";
import { qrMatrix, qrPath, contrast } from "../src/lib/qr";

test("content strings", () => {
  assert.equal(codeString({ kind: "url", value: "example.com/a" }), "https://example.com/a");
  assert.equal(codeString({ kind: "url", value: "mailto:a@b.c" }), "mailto:a@b.c");
  assert.equal(codeString({ kind: "phone", value: "(555) 123-4567" }), "tel:5551234567");
  assert.equal(codeString({ kind: "email", value: "a@b.c", subject: "Hi there" }), "mailto:a@b.c?subject=Hi%20there");
  assert.equal(codeString({ kind: "wifi", ssid: "My;Net", password: "pw", security: "WPA" }), "WIFI:T:WPA;S:My\\;Net;P:pw;;");
  assert.equal(codeString({ kind: "wifi", ssid: "Open", security: "none" }), "WIFI:T:nopass;S:Open;;");
  assert.equal(codeString({ kind: "url", value: "  " }), "");
  assert.match(codeString({ kind: "contact", name: "Maya Chen", email: "m@x.y" }), /^BEGIN:VCARD[\s\S]*FN:Maya Chen[\s\S]*END:VCARD$/);
});

test("matrix and path", () => {
  assert.equal(qrMatrix("", "M"), null);
  const m = qrMatrix("https://example.com", "M")!;
  assert.ok(m.size >= 21 && (m.size - 17) % 4 === 0);
  assert.ok(m.dark(0, 0), "finder corner is dark");
  const full = qrPath(m, "square"), holed = qrPath(m, "square", 7);
  assert.ok(holed.length < full.length);
  assert.ok(qrPath(m, "dots").includes("a0.4"));
  assert.ok(qrPath(m, "rounded").includes("a0.25"));
});

test("contrast", () => {
  assert.ok(contrast("#000000", "#ffffff") > 20);
  assert.ok(contrast("#777777", "#888888") < 2);
});

import { qrBytes, qrProblem } from "../src/lib/qr";
test("UTF-8 and size problems", () => {
  assert.deepEqual(qrBytes("é"), [0xc3, 0xa9]);
  assert.ok(qrMatrix("José Zoë 日本", "M"));
  assert.equal(qrProblem("hello", "M"), null);
  assert.match(qrProblem("x".repeat(5000), "M")!, /too long/);
  assert.equal(qrProblem("", "M"), null);
});

import { codeAudit } from "../src/lib/codeText";
test("audit across records", () => {
  const records = [{ ID: "1" }, { ID: "2" }, { ID: "2" }, { ID: "" }];
  const a = codeAudit({ content: { kind: "url", value: "x.com/{{ID}}" } }, records);
  assert.equal(a.total, 4);
  assert.equal(a.duplicate, 2);
  assert.equal(a.samples[0], "https://x.com/1");
  const b = codeAudit({ content: { kind: "text", value: "{{ID}}" } }, records);
  assert.equal(b.blank, 1);
});
