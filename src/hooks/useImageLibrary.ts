import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Asset } from "../types";
import { createResolver } from "../lib/images";
import { expandIncoming, prepareImage, zipFiles, type Incoming, type Skipped } from "../lib/importImages";
import { storeAll, storeClear, storeDelete, storePut } from "../lib/imageStore";
import { pathForUrl } from "../lib/webImages";

export type ImportReport = { added: number; replaced: number; skipped: Skipped[] };

/** The shared image library: metadata in React state, pixels in IndexedDB, object URLs created on demand. */
export function useImageLibrary() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [ready, setReady] = useState(false);
  /** Folders made by hand that hold nothing yet. A folder with pictures needs no entry here: it exists because of their paths. */
  const [emptyFolders, setEmptyFolders] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("sheetshow.libFolders") ?? "[]"); } catch { return []; } });
  useEffect(() => { try { localStorage.setItem("sheetshow.libFolders", JSON.stringify(emptyFolders)); } catch { /* ignore */ } }, [emptyFolders]);
  const addFolder = useCallback((path: string) => {
    const clean = path.split("/").map((p) => p.replace(/[\\:*?"<>|]/g, "").trim()).filter(Boolean).join("/");
    if (clean) setEmptyFolders((list) => (list.includes(clean) ? list : [...list, clean]));
    return clean;
  }, []);
  const removeFolder = useCallback((path: string) => setEmptyFolders((list) => list.filter((p) => p !== path && !p.startsWith(`${path}/`))), []);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const blobs = useRef(new Map<string, Blob>());
  const urls = useRef(new Map<string, string>());

  useEffect(() => {
    storeAll().then((rows) => {
      for (const row of rows) blobs.current.set(row.id, row.blob);
      setAssets(rows.map(({ blob: _blob, addedAt: _added, ...asset }) => asset).sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true })));
    }).catch(() => { /* private mode: the library just starts empty */ }).finally(() => setReady(true));
  }, []);

  const urlFor = useCallback((id: string | undefined) => {
    if (!id) return undefined;
    let url = urls.current.get(id);
    if (!url) { const blob = blobs.current.get(id); if (!blob) return undefined; url = URL.createObjectURL(blob); urls.current.set(id, url); }
    return url;
  }, []);

  const forget = (id: string) => { const url = urls.current.get(id); if (url) URL.revokeObjectURL(url); urls.current.delete(id); blobs.current.delete(id); };

  /** Adds images, zips (opened for you) and PDFs. Files with the same path replace the existing image. */
  const addFiles = useCallback(async (incoming: Incoming[]): Promise<ImportReport & { assets: Asset[] }> => {
    const skipped: Skipped[] = [];
    const files = await expandIncoming(incoming, skipped);
    setProgress({ done: 0, total: files.length });
    const byPath = new Map(assets.map((a) => [a.path.toLowerCase(), a]));
    const added: Asset[] = [];
    let replaced = 0;
    for (let i = 0; i < files.length; i++) {
      const prepared = await prepareImage(files[i]);
      if ("reason" in prepared) skipped.push(prepared);
      else {
        const existing = byPath.get(prepared.asset.path.toLowerCase());
        const asset = existing ? { ...prepared.asset, id: existing.id } : prepared.asset;
        if (existing) { replaced++; forget(existing.id); }
        blobs.current.set(asset.id, prepared.blob);
        try { await storePut(asset, prepared.blob); } catch { /* keep it in memory for this session */ }
        byPath.set(asset.path.toLowerCase(), asset);
        added.push(asset);
      }
      setProgress({ done: i + 1, total: files.length });
    }
    setAssets([...byPath.values()].sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true })));
    setProgress(null);
    return { added: added.length - replaced, replaced, skipped, assets: added };
  }, [assets]);

  /**
   * Downloads web pictures into the library so the project works offline and prints reliably.
   * Only works when the website allows it (CORS); the rest keep loading from the web as before.
   */
  const addRemote = useCallback(async (urls: string[], onProgress?: (done: number, total: number) => void) => {
    const known = new Set(assets.map((a) => a.sourceUrl).filter(Boolean));
    const todo = [...new Set(urls)].filter((u) => !known.has(u));
    const failed: { url: string; reason: string }[] = [];
    const added: Asset[] = [];
    let next = 0, done = 0;
    const worker = async () => {
      while (next < todo.length) {
        const url = todo[next++];
        try {
          const response = await fetch(url, { mode: "cors" });
          if (!response.ok) throw new Error(`the site answered ${response.status}`);
          const blob = await response.blob();
          const path = pathForUrl(url, blob.type);
          const prepared = await prepareImage({ blob, name: path.split("/").pop()!, path });
          if ("reason" in prepared) throw new Error("not a picture this browser can read");
          const asset: Asset = { ...prepared.asset, sourceUrl: url };
          blobs.current.set(asset.id, prepared.blob);
          try { await storePut(asset, prepared.blob); } catch { /* keep it in memory for this session */ }
          added.push(asset);
        } catch (error) {
          failed.push({ url, reason: error instanceof TypeError ? "the website doesn’t allow downloads from other sites (or you’re offline)" : (error as Error).message });
        }
        onProgress?.(++done, todo.length);
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, todo.length) }, worker));
    if (added.length) setAssets((list) => [...list, ...added].sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true })));
    return { added: added.length, failed, skipped: urls.length - todo.length };
  }, [assets]);

  const remove = useCallback(async (id: string) => {
    forget(id);
    setAssets((list) => list.filter((a) => a.id !== id));
    try { await storeDelete(id); } catch { /* ignore */ }
  }, []);

  /** Renames a picture's file (keeping its folder and extension) or moves pictures to another folder (empty = the top level). A name already taken in that folder gets a number. */
  const revise = useCallback(async (changes: { id: string; name?: string; folder?: string }[]) => {
    const next = new Map(assets.map((a) => [a.id, a]));
    const taken = new Set(assets.map((a) => a.path.toLowerCase()));
    const clean = (s: string) => s.replace(/[\\:*?"<>|]/g, "").replace(/^\/+|\/+$/g, "").trim();
    for (const change of changes) {
      const asset = next.get(change.id);
      if (!asset) continue;
      const dir = change.folder !== undefined ? clean(change.folder) : asset.path.includes("/") ? asset.path.slice(0, asset.path.lastIndexOf("/")) : "";
      const ext = asset.name.includes(".") ? asset.name.slice(asset.name.lastIndexOf(".")) : "";
      let base = change.name !== undefined ? clean(change.name).replace(/\//g, "") : asset.name;
      if (!base) base = asset.name;
      if (change.name !== undefined && ext && !base.toLowerCase().endsWith(ext.toLowerCase())) base += ext;
      const make = (n: string) => (dir ? `${dir}/${n}` : n);
      taken.delete(asset.path.toLowerCase());
      let name = base, k = 2;
      while (taken.has(make(name).toLowerCase())) { const stem = base.slice(0, base.length - ext.length); name = `${stem} ${k++}${ext}`; }
      taken.add(make(name).toLowerCase());
      const updated = { ...asset, name, path: make(name) };
      next.set(asset.id, updated);
      const blob = blobs.current.get(asset.id);
      if (blob) { try { await storePut(updated, blob); } catch { /* keep it in memory for this session */ } }
    }
    setAssets([...next.values()].sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true })));
  }, [assets]);

  const clear = useCallback(async () => {
    for (const id of [...blobs.current.keys()]) forget(id);
    setAssets([]);
    try { await storeClear(); } catch { /* ignore */ }
  }, []);

  /** Original files by path, ready for a zip. */
  const exportZip = useCallback(async () => {
    const files: Record<string, Uint8Array> = {};
    for (const asset of assets) { const blob = blobs.current.get(asset.id); if (blob) files[asset.path] = new Uint8Array(await blob.arrayBuffer()); }
    return zipFiles(files);
  }, [assets]);

  /** Restores a whole library (opening a project bundle), keeping the ids that items refer to. */
  const replaceAll = useCallback(async (entries: { asset: Asset; blob: Blob }[]) => {
    await clear();
    for (const { asset, blob } of entries) { blobs.current.set(asset.id, blob); try { await storePut(asset, blob); } catch { /* ignore */ } }
    setAssets(entries.map((e) => e.asset).sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true })));
  }, [clear]);

  const blobOf = useCallback((id: string) => blobs.current.get(id), []);
  const resolver = useMemo(() => createResolver(assets), [assets]);

  return { assets, ready, progress, urlFor, blobOf, addFiles, addRemote, remove, revise, emptyFolders, addFolder, removeFolder, clear, exportZip, replaceAll, resolver };
}

export type ImageLibrary = ReturnType<typeof useImageLibrary>;
