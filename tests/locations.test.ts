import test from "node:test";
import assert from "node:assert/strict";
import { LOCATIONS, locationById, saveTo } from "../src/lib/locations";

test("the device is available and Google Drive is listed as coming soon", () => {
  assert.equal(locationById("device")?.available, true);
  assert.equal(locationById("google-drive")?.available, false);
  assert.deepEqual(LOCATIONS.map((l) => l.id), ["device", "google-drive"]);
});

test("saving to a place that is not ready is refused with a clear message", async () => {
  await assert.rejects(() => saveTo("google-drive", { name: "x.sheetshow", blob: new Blob(["{}"]) }), /Google Drive is not available yet/);
  await assert.rejects(() => saveTo("nowhere", { name: "x", blob: new Blob([]) }), /not available/);
});
