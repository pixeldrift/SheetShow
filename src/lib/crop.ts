import { useEffect, useState } from "react";

/** How much of each edge of a picture is trimmed away, as fractions (0 to 1) of the picture's own width and height. */
export type Crop = { l: number; t: number; r: number; b: number };
export const NO_CROP: Crop = { l: 0, t: 0, r: 0, b: 0 };
export type Size = { w: number; h: number };

/** Natural pixel sizes of pictures, by address, filled in as they load. */
const byUrl = new Map<string, Size>();
/** The natural size of the picture each object last drew, so Properties and the canvas can crop without loading it again. */
const byItem = new Map<string, Size>();
export const drawnSize = (itemId: string) => byItem.get(itemId);
const SIZE_EVENT = "sheetshow:picture-size";
export const rememberSize = (itemId: string, size: Size) => {
  const had = byItem.get(itemId);
  if (!had || had.w !== size.w || had.h !== size.h) { byItem.set(itemId, size); window.dispatchEvent(new Event(SIZE_EVENT)); }
};
/** Re-renders when any picture's size becomes known. */
export function usePictureSizes() {
  const [, tick] = useState(0);
  useEffect(() => { const on = () => tick((n) => n + 1); window.addEventListener(SIZE_EVENT, on); return () => window.removeEventListener(SIZE_EVENT, on); }, []);
}

export function useNaturalSize(url: string | undefined): Size | undefined {
  const [size, setSize] = useState<Size | undefined>(url ? byUrl.get(url) : undefined);
  useEffect(() => {
    if (!url) { setSize(undefined); return; }
    const hit = byUrl.get(url);
    if (hit) { setSize(hit); return; }
    let alive = true;
    const img = new Image();
    img.onload = () => { if (!alive) return; const s = { w: img.naturalWidth, h: img.naturalHeight }; byUrl.set(url, s); setSize(s); };
    img.src = url;
    return () => { alive = false; };
  }, [url]);
  return size;
}

/** The part of the picture that actually shows: the stored crop, trimmed evenly so it has the same shape as the box ("fill" mode centers what is left over). */
export function visibleCrop(crop: Crop | undefined, size: Size | undefined, boxW: number, boxH: number, fit: "cover" | "contain" | "stretch"): Crop {
  const c = crop ?? NO_CROP;
  if (!size || fit !== "cover" || boxW <= 0 || boxH <= 0) return c;
  const rw = size.w * (1 - c.l - c.r), rh = size.h * (1 - c.t - c.b);
  const boxAspect = boxW / boxH;
  if (rw <= 0 || rh <= 0 || Math.abs(boxAspect - rw / rh) < 1e-4) return c;
  if (rw / rh > boxAspect) { const extra = (rw - rh * boxAspect) / 2 / size.w; return { ...c, l: c.l + extra, r: c.r + extra }; }
  const extra = (rh - rw / boxAspect) / 2 / size.h;
  return { ...c, t: c.t + extra, b: c.b + extra };
}

/** Where the whole picture is drawn, in the box's own units, so that the cropped part fills (or fits inside) the box. `k` is box units per natural pixel. */
export function pictureRect(size: Size, c: Crop, boxW: number, boxH: number, fit: "cover" | "contain" | "stretch") {
  const rw = Math.max(1e-6, size.w * (1 - c.l - c.r)), rh = Math.max(1e-6, size.h * (1 - c.t - c.b));
  if (fit === "stretch") { const kx = boxW / rw, ky = boxH / rh; return { x: -c.l * size.w * kx, y: -c.t * size.h * ky, w: size.w * kx, h: size.h * ky, k: kx }; }
  const k = fit === "contain" ? Math.min(boxW / rw, boxH / rh) : Math.max(boxW / rw, boxH / rh);
  return { x: (boxW - rw * k) / 2 - c.l * size.w * k, y: (boxH - rh * k) / 2 - c.t * size.h * k, w: size.w * k, h: size.h * k, k };
}

type Frame = { x: number; y: number; w: number; h: number; rotation?: number };
const MIN_SIDE = 0.05, MAX_TRIM = 0.97;

/**
 * Moves the picture's frame edges inward by `d` inches each (negative moves them out) while the picture itself stays exactly where it is on the page.
 * Returns the new frame and crop, or null when there is nothing to change. Works for turned pictures too.
 */
export function reframe(item: Frame, size: Size, vis: Crop, d: { l: number; t: number; r: number; b: number }) {
  const kx = item.w / (size.w * (1 - vis.l - vis.r)), ky = item.h / (size.h * (1 - vis.t - vis.b));
  if (!Number.isFinite(kx) || !Number.isFinite(ky)) return null;
  const clamp01 = (v: number) => Math.min(MAX_TRIM, Math.max(0, v));
  let l = clamp01(vis.l + d.l / (size.w * kx)), r = clamp01(vis.r + d.r / (size.w * kx));
  let t = clamp01(vis.t + d.t / (size.h * ky)), b = clamp01(vis.b + d.b / (size.h * ky));
  if (l + r > MAX_TRIM) { const over = l + r - MAX_TRIM; if (d.l !== 0 && d.r === 0) l -= over; else if (d.r !== 0 && d.l === 0) r -= over; else { l -= over / 2; r -= over / 2; } }
  if (t + b > MAX_TRIM) { const over = t + b - MAX_TRIM; if (d.t !== 0 && d.b === 0) t -= over; else if (d.b !== 0 && d.t === 0) b -= over; else { t -= over / 2; b -= over / 2; } }
  const dl = (l - vis.l) * size.w * kx, dr = (r - vis.r) * size.w * kx, dt = (t - vis.t) * size.h * ky, db = (b - vis.b) * size.h * ky;
  const x0 = dl, x1 = item.w - dr, y0 = dt, y1 = item.h - db;
  if (x1 - x0 < MIN_SIDE || y1 - y0 < MIN_SIDE) return null;
  const theta = ((item.rotation ?? 0) * Math.PI) / 180, cos = Math.cos(theta), sin = Math.sin(theta);
  const lx = (x0 + x1) / 2 - item.w / 2, ly = (y0 + y1) / 2 - item.h / 2; // the new center, in the old frame's axes
  const cx = item.x + item.w / 2 + lx * cos - ly * sin, cy = item.y + item.h / 2 + lx * sin + ly * cos;
  const w = x1 - x0, h = y1 - y0;
  const round = (n: number) => Math.round(n * 1000) / 1000;
  return { x: round(cx - w / 2), y: round(cy - h / 2), w: round(w), h: round(h), crop: { l: round4(l), t: round4(t), r: round4(r), b: round4(b) } as Crop };
}
const round4 = (n: number) => Math.round(n * 10000) / 10000;

/** Slides the picture inside its frame (the frame stays put): the crop window moves the opposite way. `dx`, `dy` are how far the picture moved, in inches along the frame's own axes. */
export function panCrop(item: { w: number; h: number }, size: Size, vis: Crop, dx: number, dy: number): Crop {
  const kx = item.w / (size.w * (1 - vis.l - vis.r)), ky = item.h / (size.h * (1 - vis.t - vis.b));
  const fx = Math.min(vis.r, Math.max(-vis.l, -dx / (size.w * kx))), fy = Math.min(vis.b, Math.max(-vis.t, -dy / (size.h * ky)));
  return { l: round4(vis.l + fx), r: round4(vis.r - fx), t: round4(vis.t + fy), b: round4(vis.b - fy) };
}
