/**
 * The code generator: text in, picture out. It knows nothing about where the text came from (see codeContent.ts).
 */
import qrcode from "qrcode-generator";

// Encode text as UTF-8 (the library's default drops anything beyond Latin-1); phone scanners read UTF-8 correctly.
const utf8 = new TextEncoder();
export const qrBytes = (text: string): number[] => Array.from(utf8.encode(text));
(qrcode as unknown as { stringToBytes: (s: string) => number[] }).stringToBytes = qrBytes;

export type Ecc = "L" | "M" | "Q" | "H";
export type ModuleShape = "square" | "rounded" | "dots";

export type QrMatrix = { size: number; dark: (row: number, col: number) => boolean };

/** Encodes `text`; returns null when it is empty or too long for any code. */
export function qrMatrix(text: string, ecc: Ecc): QrMatrix | null {
  if (!text) return null;
  try {
    const q = qrcode(0, ecc);
    q.addData(text);
    q.make();
    return { size: q.getModuleCount(), dark: (r, c) => q.isDark(r, c) };
  } catch { return null; }
}

/** Why a code cannot be made from this text, in plain words, or null when it is fine. */
export function qrProblem(text: string, ecc: Ecc): string | null {
  if (!text) return null;
  return qrMatrix(text, ecc) ? null : "is too long to fit in a QR code";
}

/** Is this module part of one of the three corner finder patterns (7 modules plus its 1-module gap)? */
const inFinder = (n: number, r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

/** Quiet zone (modules) around the code that scanners need. */
export const QUIET = 2;

/**
 * SVG path data for the dark modules, in module units with the origin at the code's corner (no quiet zone).
 * `hole` (in modules, centered) leaves a square gap for a logo.
 */
export function qrPath(m: QrMatrix, shape: ModuleShape, hole = 0): string {
  const n = m.size;
  const lo = (n - hole) / 2, hi = (n + hole) / 2;
  const inHole = (r: number, c: number) => hole > 0 && c + 1 > lo && c < hi && r + 1 > lo && r < hi && !inFinder(n, r, c);
  const parts: string[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!m.dark(r, c) || inHole(r, c)) continue;
      if (inFinder(n, r, c) || shape === "square") parts.push(`M${c} ${r}h1v1h-1z`);
      else if (shape === "dots") parts.push(`M${c + 0.5} ${r + 0.1}a0.4 0.4 0 1 0 0.001 0z`);
      else parts.push(`M${c + 0.25} ${r}h0.5a0.25 0.25 0 0 1 0.25 0.25v0.5a0.25 0.25 0 0 1 -0.25 0.25h-0.5a0.25 0.25 0 0 1 -0.25 -0.25v-0.5a0.25 0.25 0 0 1 0.25 -0.25z`);
    }
  }
  return parts.join("");
}

/** Share of the code's width a logo may cover at each correction level (each stays well inside what the code can recover). */
export const MAX_LOGO: Record<Ecc, number> = { L: 0, M: 0.18, Q: 0.22, H: 0.28 };

/** Luminance contrast ratio between two #rrggbb colors; scanners want about 4 or more, dark on light. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
