import { strFromU8, strToU8, unzip } from "fflate";
import type { Asset, Project } from "../types";
import { zipFiles } from "./importImages";
import { upgradeProject } from "./merge";

const KEY = "sheetshow:project:v1";

const isProject = (value: unknown): value is Project => {
  const p = value as Project;
  return !!p && p.version === 1 && Array.isArray(p.items) && Array.isArray(p.records) && !!p.template && !!p.sheet;
};

export function loadProject(): Project | null {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return isProject(parsed) ? upgradeProject({ ...parsed, fonts: parsed.fonts ?? [], sheet: { ...parsed.sheet, cropMarks: parsed.sheet.cropMarks ?? false } }) : null;
  } catch { return null; }
}

/** Returns false when the browser refused (private mode, or quota exceeded by large images). */
export function saveProject(project: Project): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(project)); return true; } catch { return false; }
}

export function downloadProject(project: Project) {
  const blob = new Blob([JSON.stringify(project)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${project.name.replace(/[^\w\- ]+/g, "").trim() || "sheetshow"}.sheetshow.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export async function readProjectFile(file: File): Promise<Project> {
  const parsed = JSON.parse(await file.text());
  if (!isProject(parsed)) throw new Error("That file isn’t a SheetShow project.");
  return { ...parsed, fonts: parsed.fonts ?? [], sheet: { ...parsed.sheet, cropMarks: parsed.sheet.cropMarks ?? false } };
}


/** Re-encodes a picture so its longest side is at most `max` pixels. Pictures that are already small, and vector or animated ones, are left alone. */
async function shrinkPicture(asset: Asset, blob: Blob, max = 1600): Promise<{ asset: Asset; blob: Blob }> {
  const type = blob.type || MIME[asset.path.toLowerCase().split(".").pop() ?? ""] || "";
  if (!/^image\/(png|jpeg|webp)$/.test(type) || typeof createImageBitmap !== "function") return { asset, blob };
  try {
    const bitmap = await createImageBitmap(blob);
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && blob.size < 400_000) { bitmap.close(); return { asset, blob }; }
    const w = Math.max(1, Math.round(bitmap.width * scale)), h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
    return out && out.size < blob.size ? { asset: { ...asset, width: w, height: h, bytes: out.size }, blob: out } : { asset, blob };
  } catch { return { asset, blob }; }
}

const toDataUri = (blob: Blob) => new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = () => reject(r.error); r.readAsDataURL(blob); });

/**
 * The project as ONE file (JSON). With `pictures`, every library picture is embedded inside it as data, so the file is
 * self-contained but larger; `shrink` first reduces big pictures to at most 1600 pixels on their longest side.
 */
export async function projectFile(project: Project, assets: Asset[], blobOf: (id: string) => Blob | undefined, options: { pictures: boolean; shrink: boolean }): Promise<Blob> {
  if (!options.pictures || !assets.length) return new Blob([JSON.stringify(project)], { type: "application/json" });
  const pictures: Record<string, string> = {};
  const kept: Asset[] = [];
  for (const original of assets) {
    const blob = blobOf(original.id);
    if (!blob) continue;
    const { asset, blob: data } = options.shrink ? await shrinkPicture(original, blob) : { asset: original, blob };
    pictures[asset.id] = await toDataUri(data);
    kept.push(asset);
  }
  return new Blob([JSON.stringify({ ...project, assets: kept, pictures })], { type: "application/json" });
}

/** About how big the file will be with the pictures embedded (base64 adds a third). */
export const embeddedSize = (assets: Asset[], blobOf: (id: string) => Blob | undefined) => Math.round(assets.reduce((n, a) => n + (blobOf(a.id)?.size ?? 0), 0) * 1.37);

export function downloadBlob(blob: Blob, filename: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

export const projectFileName = (name: string) => `${name.replace(/[^\w\- ]+/g, "").trim() || "sheetshow"}.sheetshow`;

const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", avif: "image/avif", bmp: "image/bmp" };

/** Opens either a plain .json project or a .zip bundle (returning its pictures too). */
export async function readProjectAny(file: File): Promise<{ project: Project; images?: { asset: Asset; blob: Blob }[] }> {
  const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  if (head[0] !== 0x50 || head[1] !== 0x4b) {
    // A single .sheetshow (JSON) file, possibly with the pictures embedded in it.
    const parsed = JSON.parse(await file.text()) as Project & { assets?: Asset[]; pictures?: Record<string, string> };
    if (!isProject(parsed)) throw new Error("That file isn’t a SheetShow project.");
    const { assets, pictures, ...project } = parsed;
    const images = pictures && assets ? await Promise.all(assets.filter((a) => pictures[a.id]).map(async (asset) => ({ asset, blob: await (await fetch(pictures[asset.id])).blob() }))) : undefined;
    return { project: { ...project, fonts: project.fonts ?? [], sheet: { ...project.sheet, cropMarks: project.sheet.cropMarks ?? false } }, images: images?.length ? images : undefined };
  }
  const files = await new Promise<Record<string, Uint8Array>>(async (resolve, reject) =>
    unzip(new Uint8Array(await file.arrayBuffer()), (error, data) => (error ? reject(error) : resolve(data))));
  const json = files["project.json"];
  if (!json) throw new Error("That zip isn’t a SheetShow project (no project.json inside).");
  const parsed = JSON.parse(strFromU8(json)) as Project & { assets?: Asset[] };
  if (!isProject(parsed)) throw new Error("That file isn’t a SheetShow project.");
  const images = (parsed.assets ?? []).flatMap((asset) => {
    const bytes = files[`images/${asset.id}.${asset.path.split(".").pop() ?? "bin"}`];
    return bytes ? [{ asset, blob: new Blob([bytes], { type: MIME[asset.path.toLowerCase().split(".").pop() ?? ""] ?? "" }) }] : [];
  });
  const { assets: _assets, ...project } = parsed;
  return { project: { ...project, fonts: project.fonts ?? [], sheet: { ...project.sheet, cropMarks: project.sheet.cropMarks ?? false } }, images };
}
