/**
 * Code 128 barcodes: text in, bar and space widths out. Handles ASCII 0-127 (code set B, or C for all-digit text).
 * Widths are in modules, alternating bar, space, bar... and always start with a bar.
 */
const PATTERNS = (
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 " +
  "123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 " +
  "232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 " +
  "313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 " +
  "111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 " +
  "111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 " +
  "114311 411113 411311 113141 114131 311141 411131 211412 211214 211232"
).split(" ");
const STOP = "2331112";
const START_B = 104, START_C = 105, CODE_C = 99, CODE_B = 100;

export const PATTERN_TABLE = PATTERNS;

/** Whether the text can be a Code 128 barcode (non-empty, plain ASCII, no control characters). */
export const code128Problem = (text: string): string | null => {
  if (!text) return null;
  if (/[^\x20-\x7e]/.test(text)) return "has characters a barcode can’t hold (use letters, digits and common symbols only)";
  if (text.length > 80) return "is too long for a barcode";
  return null;
};

/** The symbol values (start, data, check) for the text, or null if it cannot be encoded. */
export function code128Symbols(text: string): number[] | null {
  if (!text || code128Problem(text)) return null;
  const out: number[] = [];
  let i = 0;
  const digits = (at: number) => { let n = 0; while (/\d/.test(text[at + n] ?? "")) n++; return n; };
  // Start in set C when the text opens with at least four digits (or is all digits); otherwise set B. Switch for later digit runs of six or more.
  let setC = digits(0) >= 4 || (digits(0) === text.length && text.length >= 2);
  out.push(setC ? START_C : START_B);
  while (i < text.length) {
    if (setC) {
      if (digits(i) >= 2) { out.push(Number(text.slice(i, i + 2))); i += 2; }
      else { out.push(CODE_B); setC = false; }
    } else {
      const run = digits(i);
      if (run >= 6 || (run >= 4 && i + run === text.length)) { out.push(CODE_C); setC = true; continue; }
      out.push(text.charCodeAt(i) - 32); i++;
    }
  }
  const sum = out.reduce((acc, v, k) => acc + v * (k === 0 ? 1 : k), 0);
  out.push(sum % 103);
  return out;
}

/** Bar and space widths (modules) for the whole barcode, without the quiet zone; null when the text cannot be encoded. */
export function code128Widths(text: string): number[] | null {
  const symbols = code128Symbols(text);
  if (!symbols) return null;
  return [...symbols.map((s) => PATTERNS[s]), STOP].join("").split("").map(Number);
}

/** Quiet zone (modules) each side. */
export const BARCODE_QUIET = 10;

/** SVG path data for the bars, one unit per module, bars as 1-tall columns spanning `height` units. */
export function code128Path(widths: number[], height: number): string {
  let x = 0, d = "";
  widths.forEach((w, k) => { if (k % 2 === 0) d += `M${x} 0h${w}v${height}h${-w}z`; x += w; });
  return d;
}
export const widthsTotal = (widths: number[]) => widths.reduce((a, b) => a + b, 0);
