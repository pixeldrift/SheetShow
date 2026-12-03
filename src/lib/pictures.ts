import type { Asset, DesignItem, RecordRow } from "../types";
import type { Resolver } from "./images";
import { defaultImageSource, isWebUrl } from "./images";
import { clamp, uid } from "./data";

/** Size (inches) of a newly placed picture: 1.2" wide, as tall as its proportions need, or square when there is no picture yet. */
export function pictureBox(asset?: Asset): { w: number; h: number } {
  const w = 1.2;
  return { w, h: asset ? clamp(w / (asset.width / asset.height || 1), 0.25, 2.5) : w };
}

/** A picture placed from the library. */
export const pictureItem = (asset: Asset): DesignItem => ({ id: uid(), type: "image", x: 0.35, y: 0.35, ...pictureBox(asset), assetId: asset.id, assetName: asset.name, visible: true });

/** A picture whose file is looked up from each record's data. */
export const dataDrivenPictureItem = (columns: string[]): DesignItem => ({ id: uid(), type: "image", x: 0.35, y: 0.35, ...pictureBox(), imageSource: defaultImageSource(columns), visible: true });

/** A reference image: sized to the template, faded, locked and at the very bottom, and never printed. */
export function referenceItem(asset: Asset, template: { width: number; height: number }): DesignItem {
  const aspect = (asset.width / asset.height) || 1;
  const w = Math.min(template.width, template.height * aspect), h = w / aspect;
  return { id: uid(), type: "image", x: (template.width - w) / 2, y: (template.height - h) / 2, w, h, assetId: asset.id, assetName: asset.name, visible: true, reference: true, locked: true, opacity: 0.5 };
}

/** What changes on a picture object when `asset` is chosen for it: its file, or its fallback. A static picture keeps its width and follows the new proportions. */
export function chosenPicturePatch(item: DesignItem, target: "asset" | "fallback", asset: Asset): Partial<DesignItem> {
  if (target === "fallback") return { fallbackAssetId: asset.id };
  const box = item.imageSource ? {} : { h: Number(clamp(item.w / (asset.width / asset.height || 1), 0.1, 6).toFixed(3)) };
  return { assetId: asset.id, assetName: asset.name, src: undefined, ...box };
}

/** Records' hand-picked pictures for a data-driven object: a record maps to an asset id, or to null to go back to the rule's match. */
export function withPictureOverrides(item: DesignItem, changes: Record<string, string | null>): DesignItem {
  const next = { ...(item.overrides ?? {}) };
  for (const [recordId, assetId] of Object.entries(changes)) { if (assetId) next[recordId] = assetId; else delete next[recordId]; }
  return { ...item, overrides: next };
}

/** Distinct web addresses a data-driven picture would fetch, not yet saved in the library. */
export function webUrlsFor(item: DesignItem, records: RecordRow[], resolver: Pick<Resolver, "resolve">): string[] {
  const urls = new Set<string>();
  for (const record of records) { const m = resolver.resolve(item, record); for (const x of [m, ...m.alternates]) if (x.url && isWebUrl(x.url)) urls.add(x.url); }
  return [...urls];
}

export type StatusMessage = { text: string; kind: "info" | "ok" | "warn"; busy?: boolean; detail?: string[] };

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const savingMessage = (n: number): StatusMessage => ({ text: `Saving ${plural(n, "web picture")} to the library…`, kind: "info", busy: true });
export const savedMessage = (added: number, total: number, failed: { reason: string }[]): StatusMessage => failed.length
  ? { text: `Saved ${added} of ${total}. ${failed.length} couldn’t be downloaded; they’ll still load from the web when printing.`, kind: "warn", detail: [...new Set(failed.map((f) => f.reason))] }
  : { text: `Saved ${plural(added, "picture")} to the library. They now work offline and travel with the project.`, kind: "ok" };
export const checkedMessage = (loaded: number, failed: string[]): StatusMessage => failed.length
  ? { text: `${loaded} loaded, ${failed.length} didn’t.`, kind: "warn", detail: failed.slice(0, 5) }
  : { text: `All ${loaded} web pictures loaded.`, kind: "ok" };
