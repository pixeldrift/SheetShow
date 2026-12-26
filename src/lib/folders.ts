import type { Asset } from "../types";

/** The folder a picture sits in ("" is the top level; "a/b" is a folder inside "a"). */
export const folderOf = (path: string): string => (path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "");

export type FolderEntry = { name: string; path: string; count: number };

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, undefined, { numeric: true });

/** The folders directly inside `parent`, each with how many pictures it holds in all (subfolders included). */
export function subfolders(assets: Asset[], parent: string, empty: string[] = []): FolderEntry[] {
  const prefix = parent ? `${parent}/` : "";
  const found = new Map<string, FolderEntry>();
  const note = (rest: string, count: number) => {
    const slash = rest.indexOf("/");
    const name = slash < 0 ? rest : rest.slice(0, slash);
    if (slash < 0 && count > 0) return; // a picture directly here, not a folder
    const entry = found.get(name) ?? { name, path: prefix + name, count: 0 };
    entry.count += count;
    found.set(name, entry);
  };
  for (const asset of assets) if (asset.path.startsWith(prefix)) note(asset.path.slice(prefix.length), 1);
  // Folders you made that hold nothing yet (and the folders above them).
  for (const path of empty) if (path.startsWith(prefix) && path.length > prefix.length) note(path.slice(prefix.length), 0);
  return [...found.values()].sort(byName);
}

/** The pictures directly in `folder` (not the ones in its subfolders). */
export const picturesIn = (assets: Asset[], folder: string): Asset[] => assets.filter((a) => folderOf(a.path) === folder);

/** The folder trail to show above the list: [{name: "Photos", path: "Photos"}, {name: "Staff", path: "Photos/Staff"}]. */
export const trail = (folder: string): { name: string; path: string }[] =>
  folder ? folder.split("/").map((name, i, parts) => ({ name, path: parts.slice(0, i + 1).join("/") })) : [];

export type TreeRow = { kind: "folder"; path: string; name: string; depth: number; count: number; open: boolean } | { kind: "picture"; asset: Asset; depth: number };

/** The rows of a file-explorer style list: each folder, then (when it is open) what is inside it. */
export function treeRows(assets: Asset[], open: Set<string>, parent = "", depth = 0, empty: string[] = [], order: (list: Asset[]) => Asset[] = (l) => l): TreeRow[] {
  const rows: TreeRow[] = [];
  for (const f of subfolders(assets, parent, empty)) {
    const isOpen = open.has(f.path);
    rows.push({ kind: "folder", path: f.path, name: f.name, depth, count: f.count, open: isOpen });
    if (isOpen) rows.push(...treeRows(assets, open, f.path, depth + 1, empty, order));
  }
  for (const asset of order(picturesIn(assets, parent))) rows.push({ kind: "picture", asset, depth });
  return rows;
}
