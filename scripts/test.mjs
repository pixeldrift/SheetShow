// Runs every tests/*.test.ts with Node's built-in test runner. esbuild (already a Vite dependency) compiles them; no extra packages.
import { build } from "esbuild";
import { readdirSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const files = readdirSync("tests").filter((f) => f.endsWith(".test.ts")).map((f) => join("tests", f));
// Compiled inside the project (not /tmp) so the packages left external (react, papaparse…) resolve.
mkdirSync(".test-build", { recursive: true });
const out = mkdtempSync(join(".test-build", "run-"));
try {
  await build({ entryPoints: files, outdir: out, bundle: true, platform: "node", format: "esm", packages: "external", jsx: "automatic", outExtension: { ".js": ".mjs" }, logLevel: "error" });
  const run = spawnSync(process.execPath, ["--test", ...files.map((f) => join(out, f.replace(/^tests[\\/]/, "").replace(/\.ts$/, ".mjs")))], { stdio: "inherit" });
  process.exitCode = run.status ?? 1;
} finally { rmSync(out, { recursive: true, force: true }); }
