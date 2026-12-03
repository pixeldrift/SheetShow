// Runs every tests/*.test.ts with Node's built-in test runner. esbuild (already a Vite dependency) compiles them; no extra packages.
import { build } from "esbuild";
import { readdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const files = readdirSync("tests").filter((f) => f.endsWith(".test.ts")).map((f) => join("tests", f));
const out = mkdtempSync(join(tmpdir(), "sheetshow-tests-"));
try {
  await build({ entryPoints: files, outdir: out, bundle: true, platform: "node", format: "esm", outExtension: { ".js": ".mjs" }, logLevel: "error" });
  const run = spawnSync(process.execPath, ["--test", ...files.map((f) => join(out, f.replace(/^tests[\\/]/, "").replace(/\.ts$/, ".mjs")))], { stdio: "inherit" });
  process.exitCode = run.status ?? 1;
} finally { rmSync(out, { recursive: true, force: true }); }
