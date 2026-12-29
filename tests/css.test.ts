import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// The style sheets follow a few simple rules (see the header of src/styles/index.css). These checks keep them true.
const DIR = join(process.cwd(), "src", "styles");
const files = readdirSync(DIR).filter((f) => /^\d\d-.*\.css$/.test(f)).sort();
const read = (f: string) => readFileSync(join(DIR, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

test("colors are defined once, in 01-tokens.css (print may use pure black)", () => {
  const bad: string[] = [];
  for (const f of files) {
    if (f === "01-tokens.css" || f === "99-print.css") continue;
    // data: URLs may carry their own colors
    const css = read(f).replace(/url\([^)]*\)/g, "");
    for (const m of css.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) bad.push(`${f}: ${m[0]}`);
  }
  assert.deepEqual(bad, []);
});

test("each selector has exactly one rule at the top level", () => {
  const seen = new Map<string, string>();
  const dup: string[] = [];
  for (const f of files) {
    const css = read(f);
    let depth = 0, head = 0;
    for (let i = 0; i < css.length; i++) {
      const c = css[i];
      if (c === "{") {
        if (depth === 0) {
          const h = css.slice(head, i).trim();
          if (!h.startsWith("@")) {
            for (const sel of h.split(/,(?![^(]*\))/).map((s) => s.trim())) {
              if (seen.has(sel)) dup.push(`${sel} (${seen.get(sel)} and ${f})`);
              else seen.set(sel, f);
            }
          }
        }
        depth++;
      } else if (c === "}") {
        depth--;
        if (depth === 0) head = i + 1;
      }
    }
  }
  assert.deepEqual(dup, []);
});

test("media queries use only the documented widths and are spelled with a space after @media when needed", () => {
  const allowed = new Set(["620", "850", "851", "1000", "1100"]);
  const bad: string[] = [];
  for (const f of files.concat("99-print.css").filter((v, i, a) => a.indexOf(v) === i)) {
    const css = read(f);
    for (const m of css.matchAll(/@media([^{]*)\{/g)) {
      const q = m[1];
      if (/^[a-z]/i.test(q)) bad.push(`${f}: @media${q} (missing space)`);
      for (const w of q.matchAll(/(?:min|max)-width:\s*(\d+)px/g)) if (!allowed.has(w[1])) bad.push(`${f}: ${w[0]}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("spacing, type size, radius and layers come from the tokens", () => {
  const bad: string[] = [];
  const skip = /calc\(|env\(|min\(|max\(|clamp\(|url\(/;
  for (const f of files) {
    if (f === "01-tokens.css") continue;
    for (const m of read(f).matchAll(/(?:^|[;{\s])(font-size|border-radius|z-index)\s*:\s*([^;}]+)/g)) {
      const v = m[2].trim();
      if (m[1] === "font-size" && /^[\d.]+px/.test(v)) bad.push(`${f}: font-size:${v}`);
      if (m[1] === "z-index" && /^\d{3,}$/.test(v)) bad.push(`${f}: z-index:${v}`);
      if (m[1] === "border-radius" && !skip.test(v) && /(?<![\w-])\d+px/.test(v)) bad.push(`${f}: border-radius:${v}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("components take colors from designColors.ts or the CSS tokens, never a hex of their own", () => {
  const ok = new Set(["lib/designColors.ts", "components/Logo.tsx"]); // the logo is a brand mark with its own colors
  const bad: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== "templates") walk(p); continue; } // templates are sample designs, their own folder
      if (!/\.tsx?$/.test(e.name)) continue;
      const rel = p.slice(join(process.cwd(), "src").length + 1).replace(/\\/g, "/");
      if (ok.has(rel)) continue;
      readFileSync(p, "utf8").split("\n").forEach((line, i) => {
        if (/data:image/.test(line)) return; // the rotate cursor is an image of its own
        for (const m of line.matchAll(/["'`]#[0-9a-fA-F]{3,8}["'`]/g)) bad.push(`${rel}:${i + 1} ${m[0]}`);
      });
    }
  };
  walk(join(process.cwd(), "src"));
  assert.deepEqual(bad, []);
});
