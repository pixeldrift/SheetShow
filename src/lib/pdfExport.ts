import { DESIGN } from "./designColors";
/**
 * Saves the print run as a PDF file without the browser's print dialog (which phones and installed apps often lack).
 * Each page is drawn to an image at about 200 dpi, with its fonts and pictures embedded, and the images are wrapped in a PDF.
 * The pages are exactly the ones Print uses, so what you see in Output is what you get.
 */

const DPI = 200;
const MAX_PIXELS = 14_000_000; // phone browsers refuse bigger canvases

const dataUri = async (url: string): Promise<string> => {
  const blob = await (await fetch(url)).blob();
  return new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = reject; r.readAsDataURL(blob); });
};

const fontCache = new Map<string, Promise<string>>();
/** @font-face rules for a Google family with the font files inlined (an SVG image cannot load anything from the network). */
function fontCss(family: string): Promise<string> {
  const hit = fontCache.get(family);
  if (hit) return hit;
  const name = encodeURIComponent(family).replace(/%20/g, "+");
  const job = (async () => {
    for (const spec of [`${name}:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700`, name]) {
      try {
        const res = await fetch(`https://fonts.googleapis.com/css2?family=${spec}&display=swap`);
        if (!res.ok) continue;
        let css = await res.text();
        const urls = [...new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]))];
        const inlined = await Promise.all(urls.map(async (u) => [u, await dataUri(u).catch(() => u)] as const));
        for (const [u, d] of inlined) css = css.split(u).join(d);
        return css;
      } catch { /* try the plain request */ }
    }
    return "";
  })();
  fontCache.set(family, job);
  return job;
}

/** The app's own rules (same-origin sheets), so the cloned pages look the same away from the app. */
function appCss(): string {
  let out = "";
  for (const sheet of Array.from(document.styleSheets)) {
    try { for (const rule of Array.from(sheet.cssRules)) if (!(rule instanceof CSSMediaRule && /print/.test(rule.conditionText)) && !(rule instanceof CSSImportRule) && !/^@page/.test(rule.cssText)) out += rule.cssText + "\n"; } catch { /* a sheet from another site */ }
  }
  return out;
}

const familiesIn = (root: Element): string[] => {
  const seen = new Set<string>();
  for (const el of [root, ...Array.from(root.querySelectorAll("*"))]) {
    const first = getComputedStyle(el).fontFamily.split(",")[0]?.trim().replace(/^["']|["']$/g, "");
    if (first) seen.add(first);
  }
  return [...seen].filter((f) => !/^(sans-serif|serif|monospace|system-ui|Arial|Helvetica)$/i.test(f));
};

/** Pictures become data so the image document can show them. A picture that cannot be fetched is left as it was. */
async function inlinePictures(root: Element) {
  const jobs: Promise<void>[] = [];
  for (const el of Array.from(root.querySelectorAll("img, image"))) {
    const attr = el.hasAttribute("href") ? "href" : el.hasAttribute("src") ? "src" : null;
    const url = attr && el.getAttribute(attr);
    if (url && !url.startsWith("data:")) jobs.push(dataUri(url).then((d) => el.setAttribute(attr!, d)).catch(() => undefined));
  }
  for (const el of Array.from(root.querySelectorAll<HTMLElement>("[style*='url(']"))) {
    const m = el.style.backgroundImage.match(/url\(["']?([^"')]+)["']?\)/);
    if (m && !m[1].startsWith("data:")) jobs.push(dataUri(m[1]).then((d) => { el.style.backgroundImage = `url("${d}")`; }).catch(() => undefined));
  }
  await Promise.all(jobs);
}

async function pageImage(page: HTMLElement, css: string): Promise<{ jpeg: Uint8Array; w: number; h: number; wIn: number; hIn: number }> {
  const wPx = page.offsetWidth || parseFloat(page.style.width) * 96, hPx = page.offsetHeight || parseFloat(page.style.height) * 96;
  const wrap = document.createElement("div");
  wrap.className = "print-root";
  wrap.setAttribute("style", "display:block;margin:0");
  const clone = page.cloneNode(true) as HTMLElement;
  clone.style.cssText += `;width:${wPx}px;height:${hPx}px;margin:0`;
  wrap.appendChild(clone);
  await inlinePictures(wrap);
  const families = familiesIn(page);
  const fonts = (await Promise.all(families.map(fontCss))).join("\n");
  const body = new XMLSerializer().serializeToString(wrap);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${wPx}" height="${hPx}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${wPx}px;height:${hPx}px;background:#fff"><style>${css.replace(/</g, "\\3c ")}\n${fonts}</style>${body}</div></foreignObject></svg>`;
  const scale = Math.min(DPI / 96, Math.sqrt(MAX_PIXELS / (wPx * hPx)));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(wPx * scale)); canvas.height = Math.max(1, Math.round(hPx * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = DESIGN.white; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await img.decode();
  // Safari paints fonts and pictures in an image only from the second draw.
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob: Blob = await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not draw a page"))), "image/jpeg", 0.92));
  return { jpeg: new Uint8Array(await blob.arrayBuffer()), w: canvas.width, h: canvas.height, wIn: wPx / 96, hIn: hPx / 96 };
}

/** A PDF with one full-page JPEG per page. */
function buildPdf(pages: { jpeg: Uint8Array; w: number; h: number; wIn: number; hIn: number }[]): Blob {
  const enc = new TextEncoder();
  const parts: (string | Uint8Array)[] = ["%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n"];
  const offsets: number[] = [];
  let length = parts[0].length as number;
  const push = (x: string | Uint8Array) => { parts.push(x); length += typeof x === "string" ? enc.encode(x).length : x.length; };
  const obj = (n: number, body: string | (string | Uint8Array)[]) => { offsets[n] = length; push(`${n} 0 obj\n`); for (const b of Array.isArray(body) ? body : [body]) push(b); push("\nendobj\n"); };
  // Objects: 1 catalog, 2 pages, then per page: page, content, image.
  const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${kids}] >>`);
  pages.forEach((p, i) => {
    const n = 3 + i * 3, wPt = (p.wIn * 72).toFixed(2), hPt = (p.hIn * 72).toFixed(2);
    const content = `q ${wPt} 0 0 ${hPt} 0 0 cm /Im0 Do Q`;
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im0 ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    obj(n + 1, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    obj(n + 2, [`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`, p.jpeg, "\nendstream"]);
  });
  const total = 3 + pages.length * 3;
  const xref = length;
  push(`xref\n0 ${total}\n0000000000 65535 f \n` + Array.from({ length: total - 1 }, (_, k) => `${String(offsets[k + 1]).padStart(10, "0")} 00000 n \n`).join(""));
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}

/** Builds the PDF from the mounted print run (`.print-root`). Reports progress as pages finish. */
export async function pdfFromPrintRun(root: Element, onProgress?: (done: number, total: number) => void): Promise<Blob> {
  const pages = Array.from(root.querySelectorAll<HTMLElement>(".print-page"));
  if (!pages.length) throw new Error("There is nothing to save yet.");
  try { await document.fonts.ready; } catch { /* carry on */ }
  const css = appCss();
  const done: Awaited<ReturnType<typeof pageImage>>[] = [];
  for (const page of pages) { onProgress?.(done.length, pages.length); done.push(await pageImage(page, css)); }
  onProgress?.(pages.length, pages.length);
  return buildPdf(done);
}

/** Hands the file to the person: the phone's share sheet where it can take files (Save to Files, AirDrop, Drive…), otherwise a download. */
export async function deliverPdf(blob: Blob, name: string) {
  const file = new File([blob], name, { type: "application/pdf" });
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  const touch = window.matchMedia("(pointer: coarse)").matches;
  if (touch && nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], title: name }); return "shared" as const; } catch (e) { if ((e as DOMException).name === "AbortError") return "cancelled" as const; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return "downloaded" as const;
}
