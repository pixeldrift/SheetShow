// Browser benchmarks: node scripts/bench.cjs [records]. Needs `npm run build` and `npx vite preview --port 4599` running.
// Prints timings for the interactions that get slow first: opening a big data set, stepping through records, typing, dragging, and a print check.
const { chromium } = require("playwright");
const fs = require("fs"), os = require("os"), path = require("path");
const N = Number(process.argv[2] || 5000);
(async () => {
  const csv = ["First,Last,Title,Company,Email,City,State,Notes", ...Array.from({ length: N }, (_, i) => `First${i},Last${i},Title ${i},Company ${i % 50},p${i}@example.com,City ${i % 90},ST,${"note ".repeat(8)}`)].join("\n");
  const file = path.join(os.tmpdir(), `bench-${N}.csv`);
  fs.writeFileSync(file, csv);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  p.setDefaultTimeout(60000);
  await p.addInitScript(() => localStorage.setItem("sheetshow.guide", JSON.stringify({ welcomeSeen: true, tours: false, sparks: false })));
  await p.goto("http://localhost:4599/SheetShow/");
  await p.waitForTimeout(800);
  const frame = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const time = async (label, fn) => { const t = Date.now(); await fn(); await frame(); console.log(label.padEnd(44), String(Date.now() - t).padStart(6), "ms"); };

  await p.locator(".topbar").getByText("Data", { exact: true }).click();
  await time(`import ${N} records`, async () => { await p.locator('input[type=file][accept*=".csv"]').first().setInputFiles(file); await p.waitForTimeout(1500); });
  console.log("records loaded".padEnd(44), String((await p.locator("body").innerText()).match(/\/\s*(\d+)/)?.[1] ?? "?").padStart(6));
  await time("back to Template tab", async () => { await p.locator(".topbar").getByText("Template", { exact: true }).click(); });
  await time("step to next record x20", async () => { for (let i = 0; i < 20; i++) { await p.locator('button[aria-label="Next record"]:not([disabled])').click(); } });
  await p.getByLabel("Add text").click(); await p.waitForTimeout(300);
  const box = p.locator(".token-box [contenteditable]").first();
  await box.click();
  await time("type 60 characters", async () => { await p.keyboard.type("The quick brown fox jumps over the lazy dog, again and again!!!!", { delay: 0 }); });
  await time("nudge selection x30 (arrow keys)", async () => { await p.locator("svg.template-svg").click({ position: { x: 5, y: 5 }, force: true }); for (let i = 0; i < 30; i++) await p.keyboard.press("ArrowRight"); });
  await time("undo x30", async () => { for (let i = 0; i < 30; i++) await p.keyboard.press("Control+z"); });
  await p.locator(".topbar").getByText("Output", { exact: true }).click();
  await time("Output tab (text-fit check, all records)", async () => { await p.waitForTimeout(500); });
  const heap = await p.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1);
  console.log("JS heap".padEnd(44), String(heap).padStart(6), "MB");
  await b.close();
})();
