import { askConfirm } from "../lib/ask";
import { useEffect, useMemo, useState } from "react";
import { ChevronRight, CornerLeftUp, Database, Download, Folder, FolderPlus, FolderPlus as NewFolderIcon, LayoutGrid, List, Pencil, Search, Trash2, X } from "lucide-react";
import type { Asset } from "../types";
import type { ImageLibrary, ImportReport } from "../hooks/useImageLibrary";
import { incomingFromDrop, type Incoming } from "../lib/importImages";
import { DropZone } from "./DropZone";
import { folderOf, picturesIn, subfolders, trail, treeRows } from "../lib/folders";

type Props = {
  library: ImageLibrary;
  /** When set, clicking a picture chooses it (and a single dropped image is chosen automatically). */
  onPick?: (asset: Asset) => void;
  title?: string;
  /** Offered in the footer when inserting from the toolbar. */
  onInsertDataDriven?: () => void;
  onClose: () => void;
};

type Size = "s" | "m" | "l";
type Sort = "name" | "nameDesc" | "big" | "wide";
const SORTS: { id: Sort; label: string }[] = [{ id: "name", label: "Name A–Z" }, { id: "nameDesc", label: "Name Z–A" }, { id: "big", label: "Largest file" }, { id: "wide", label: "Largest picture" }];
const sorted = (list: Asset[], by: Sort): Asset[] => [...list].sort((a, b) => by === "nameDesc" ? b.name.localeCompare(a.name, undefined, { numeric: true }) : by === "big" ? b.bytes - a.bytes : by === "wide" ? b.width * b.height - a.width * a.height : a.name.localeCompare(b.name, undefined, { numeric: true }));
const SIZES: { id: Size; label: string; px: number }[] = [{ id: "s", label: "Small", px: 72 }, { id: "m", label: "Medium", px: 108 }, { id: "l", label: "Large", px: 172 }];
const formatBytes = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

/** The shared image library: add (drop / browse / folder / zip), browse, remove, download everything as a zip. */
export function ImageLibraryDialog({ library, onPick, title = "Image library", onInsertDataDriven, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [report, setReport] = useState<ImportReport | null>(null);
  const [zipping, setZipping] = useState(false);
  const [size, setSize] = useState<Size>(() => (localStorage.getItem("sheetshow.libSize") as Size) || "m");
  const [folder, setFolder] = useState(""); // the folder being looked into ("" = the top level)
  const [view, setView] = useState<"grid" | "tree">(() => (localStorage.getItem("sheetshow.libView") === "tree" ? "tree" : "grid"));
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<Sort>(() => (localStorage.getItem("sheetshow.libSort") as Sort) || "name");
  const [making, setMaking] = useState(false);
  const [folderName, setFolderName] = useState("");
  useEffect(() => { localStorage.setItem("sheetshow.libSort", sort); }, [sort]);
  useEffect(() => { localStorage.setItem("sheetshow.libView", view); }, [view]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftFolder, setDraftFolder] = useState("");
  const [dragging, setDragging] = useState(false);
  useEffect(() => { localStorage.setItem("sheetshow.libSize", size); }, [size]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const searching = query.trim().length > 0;
  /** Search looks through every folder; otherwise the grid shows what is directly in the current folder. */
  const found = useMemo(() => { const q = query.trim().toLowerCase(); return q ? sorted(library.assets.filter((x) => x.path.toLowerCase().includes(q)), sort) : []; }, [library.assets, query, sort]);
  const here = useMemo(() => sorted(picturesIn(library.assets, folder), sort), [library.assets, folder, sort]);
  const inside = useMemo(() => subfolders(library.assets, folder, library.emptyFolders), [library.assets, folder, library.emptyFolders]);
  const rows = useMemo(() => treeRows(library.assets, open, "", 0, library.emptyFolders, (l) => sorted(l, sort)), [library.assets, open, library.emptyFolders, sort]);
  const hasFolders = library.assets.some((x) => x.path.includes("/")) || library.emptyFolders.length > 0;
  const createFolder = () => {
    const made = library.addFolder(folder && view === "grid" ? `${folder}/${folderName}` : folderName);
    if (!made) return;
    setMaking(false); setFolderName(""); setQuery("");
    if (view === "grid") setFolder(made); else setOpen((prev) => new Set([...prev, ...made.split("/").map((_, i, p) => p.slice(0, i + 1).join("/"))]));
  };
  const toggleOpen = (path: string) => setOpen((prev) => { const next = new Set(prev); if (next.has(path)) next.delete(path); else next.add(path); return next; });
  // A folder that no longer exists (its last picture moved or was removed) sends you back up.
  useEffect(() => { if (folder && !library.assets.some((x) => x.path.startsWith(`${folder}/`)) && !library.emptyFolders.some((x) => x === folder || x.startsWith(`${folder}/`))) setFolder(folderOf(folder)); }, [library.assets, library.emptyFolders, folder]);
  const startEdit = (asset: Asset) => { setEditing(asset.id); setDraftName(asset.name.replace(/\.[^.]+$/, "")); setDraftFolder(folderOf(asset.path)); };
  const saveEdit = async (asset: Asset) => { await library.revise([{ id: asset.id, name: draftName, folder: draftFolder }]); setEditing(null); };
  const total = library.assets.reduce((sum, a) => sum + a.bytes, 0);

  const add = async (files: Incoming[]) => {
    if (!files.length) return;
    const result = await library.addFiles(files);
    setReport(result);
    if (onPick && result.assets.length === 1 && library.assets.length === 0) onPick(result.assets[0]);
  };

  const download = async () => {
    setZipping(true);
    try {
      const blob = await library.exportZip();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "sheetshow-images.zip";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 2000);
    } finally { setZipping(false); }
  };

  return (
    <div className="dialog-scrim" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dialog library-dialog" role="dialog" aria-modal="true" aria-labelledby="lib-title">
        <div className="dialog-head">
          <div><h2 id="lib-title">{title}</h2><p>{library.assets.length ? `${library.assets.length} pictures · ${formatBytes(total)} · stored in this browser` : "Add the pictures your records will use. They stay in this browser and go with the project when you save it."}</p></div>
          <button className="icon-button" aria-label="Close" onClick={onClose}><X size={17} /></button>
        </div>

        <div className={dragging ? "library-body dragging" : "library-body"}
          onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragging(true); } }}
          onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false); }}
          onDrop={async (e) => { if (!e.dataTransfer.types.includes("Files")) return; e.preventDefault(); setDragging(false); add(await incomingFromDrop(e.dataTransfer)); }}>
          <div className="library-top">
            <DropZone onIncoming={add} progress={library.progress} compact={library.assets.length > 0} />
            {report && (
              <div className="import-report" role="status">
                <span>{report.added ? `Added ${report.added}` : "Nothing new added"}{report.replaced ? ` · replaced ${report.replaced}` : ""}{report.skipped.length ? ` · skipped ${report.skipped.length}` : ""}</span>
                <button className="link-button" onClick={() => setReport(null)}>Dismiss</button>
                {report.skipped.length > 0 && <ul>{report.skipped.slice(0, 6).map((s, i) => <li key={i}><strong>{s.name}</strong> — {s.reason}</li>)}{report.skipped.length > 6 && <li>and {report.skipped.length - 6} more</li>}</ul>}
              </div>
            )}
            {library.assets.length > 0 && (
              <>
                <div className="library-tools">
                  <div className="field-search library-search"><Search size={14} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search pictures…" aria-label="Search pictures" /></div>
                  <select className="select library-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort pictures by">{SORTS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
                  <button className="icon-button new-folder" aria-label="New folder" title={folder && view === "grid" ? `New folder inside ${folder}` : "New folder"} aria-pressed={making} onClick={() => setMaking((m) => !m)}><NewFolderIcon size={17} /></button>
                  <div className="segmented" role="group" aria-label="Thumbnail size">
                    {SIZES.map((z) => <button key={z.id} className={size === z.id ? "active" : ""} aria-pressed={size === z.id} onClick={() => setSize(z.id)}>{z.label}</button>)}
                  </div>
                </div>
                {making && (
                  <form className="new-folder-form" onSubmit={(e) => { e.preventDefault(); createFolder(); }}>
                    <Folder size={16} />
                    <input className="property-input" value={folderName} onChange={(e) => setFolderName(e.target.value)} placeholder={folder && view === "grid" ? `New folder inside ${folder}` : "Folder name"} aria-label="New folder name" autoFocus />
                    <button type="button" className="button" onClick={() => { setMaking(false); setFolderName(""); }}>Cancel</button>
                    <button type="submit" className="button primary" disabled={!folderName.trim()}>Create</button>
                  </form>
                )}
                {hasFolders && !searching && (
                  <div className="library-nav">
                    <div className="segmented" role="group" aria-label="How to list pictures">
                      <button className={view === "grid" ? "active" : ""} aria-pressed={view === "grid"} onClick={() => setView("grid")} title="Thumbnails, opening folders one at a time"><LayoutGrid size={13} /> Grid</button>
                      <button className={view === "tree" ? "active" : ""} aria-pressed={view === "tree"} onClick={() => setView("tree")} title="A list with folders that open and close"><List size={13} /> List</button>
                    </div>
                    {view === "grid" && (
                      <nav className="crumbs" aria-label="Folder path">
                        <button className="crumb" disabled={!folder} onClick={() => setFolder(folderOf(folder))} aria-label="Up one folder" title="Up one folder"><CornerLeftUp size={14} /></button>
                        <button className={folder ? "crumb" : "crumb here"} onClick={() => setFolder("")}>All pictures</button>
                        {trail(folder).map((t, i, all) => <span key={t.path} className="crumb-part"><ChevronRight size={12} /><button className={i === all.length - 1 ? "crumb here" : "crumb"} onClick={() => setFolder(t.path)}>{t.name}</button></span>)}
                      </nav>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="library-scroll" data-scroll style={{ "--thumb": `${SIZES.find((z) => z.id === size)!.px}px` } as React.CSSProperties}>
            {library.assets.length > 0 && (searching || view === "grid" || !hasFolders) && (
              <div className="thumb-grid">
                {!searching && inside.map((f) => (
                  <div key={f.path} className="folder-wrap"><button className="folder-card" onClick={() => setFolder(f.path)} aria-label={`Open folder ${f.name}, ${f.count} pictures`}>
                    <Folder size={34} /><span className="thumb-name">{f.name}</span><small>{f.count ? `${f.count} ${f.count === 1 ? "picture" : "pictures"}` : "Empty"}</small>
                  </button>{f.count === 0 && <button className="thumb-remove show" aria-label={`Delete empty folder ${f.name}`} title="Delete this empty folder" onClick={() => library.removeFolder(f.path)}><X size={12} /></button>}</div>
                ))}
                {(searching ? found : here).map((asset) => (
                  <div key={asset.id} className="thumb-card">
                    <button className="thumb" title={onPick ? `Use ${asset.path}` : asset.path} onClick={() => onPick?.(asset)} disabled={!onPick} aria-label={onPick ? `Use ${asset.path}` : asset.path}>
                      <img src={library.urlFor(asset.id)} alt="" loading="lazy" draggable={false} />
                    </button>
                    <span className="thumb-name" title={asset.path}>{asset.name}</span>
                    <button className="thumb-edit" aria-label={`Rename or move ${asset.name}`} title="Rename or move to a folder" onClick={() => (editing === asset.id ? setEditing(null) : startEdit(asset))}><Pencil size={12} /></button>
                    <button className="thumb-remove" aria-label={`Remove ${asset.name}`} title="Remove from library" onClick={() => library.remove(asset.id)}><X size={12} /></button>
                  </div>
                ))}
                {searching && !found.length && <p className="empty-note">No pictures match “{query}”.</p>}
                {!searching && !inside.length && !here.length && <p className="empty-note">This folder is empty.</p>}
              </div>
            )}
            {library.assets.length > 0 && !searching && view === "tree" && hasFolders && (
              <ul className="tree-list" role="tree">
                {rows.map((row) => row.kind === "folder" ? (
                  <li key={`f:${row.path}`} role="treeitem" aria-expanded={row.open} style={{ paddingLeft: row.depth * 18 }}>
                    <button className="tree-row folder" onClick={() => toggleOpen(row.path)}>
                      <ChevronRight size={14} className={row.open ? "twirl open" : "twirl"} /><Folder size={16} /><span className="tree-name">{row.name}</span><small>{row.count}</small>
                    </button>
                    {row.count === 0 && <button className="thumb-remove inline show" aria-label={`Delete empty folder ${row.name}`} title="Delete this empty folder" onClick={() => library.removeFolder(row.path)}><X size={12} /></button>}
                  </li>
                ) : (
                  <li key={row.asset.id} role="treeitem" style={{ paddingLeft: row.depth * 18 }}>
                    <div className="tree-row picture">
                      <button className="tree-pick" onClick={() => onPick?.(row.asset)} disabled={!onPick} title={onPick ? `Use ${row.asset.path}` : row.asset.path}>
                        <span className="tree-thumb" style={{ width: SIZES.find((z) => z.id === size)!.px / 2.2, height: SIZES.find((z) => z.id === size)!.px / 2.2 }}><img src={library.urlFor(row.asset.id)} alt="" loading="lazy" draggable={false} /></span>
                        <span className="tree-name">{row.asset.name}</span><small>{row.asset.width} × {row.asset.height}</small>
                      </button>
                      <button className="thumb-edit inline" aria-label={`Rename or move ${row.asset.name}`} title="Rename or move to a folder" onClick={() => (editing === row.asset.id ? setEditing(null) : startEdit(row.asset))}><Pencil size={12} /></button>
                      <button className="thumb-remove inline" aria-label={`Remove ${row.asset.name}`} title="Remove from library" onClick={() => library.remove(row.asset.id)}><X size={12} /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <datalist id="library-folders">{[...new Set([...library.assets.map((x) => folderOf(x.path)), ...library.emptyFolders].filter(Boolean))].map((f) => <option key={f} value={f} />)}</datalist>
          {editing && (() => {
            const asset = library.assets.find((x) => x.id === editing);
            if (!asset) return null;
            return (
              <form className="library-editor" onSubmit={(e) => { e.preventDefault(); saveEdit(asset); }}>
                <label>Name<input className="property-input" value={draftName} onChange={(e) => setDraftName(e.target.value)} autoFocus aria-label="Picture name" /></label>
                <label>Folder<input className="property-input" list="library-folders" value={draftFolder} onChange={(e) => setDraftFolder(e.target.value)} placeholder="None" aria-label="Folder" /></label>
                <div className="property-actions"><button type="button" className="button" onClick={() => setEditing(null)}>Cancel</button><button type="submit" className="button primary"><FolderPlus size={13} /> Save</button></div>
                <p className="hint">A picture is matched to a record by its file name, so renaming changes what it matches.</p>
              </form>
            );
          })()}
          {dragging && <div className="library-drop-hint" aria-hidden="true">Drop to add to the library</div>}
          {onInsertDataDriven && (
            <section className="data-picture-card" aria-label="Pictures that change with your data">
              <Database size={18} aria-hidden="true" />
              <div>
                <strong>Different picture for each record?</strong>
                <button className="button" onClick={onInsertDataDriven}>Set up a data-driven picture…</button>
              </div>
            </section>
          )}
        </div>

        <div className="dialog-foot">
          {library.assets.length > 0 && (
            <>
              <button className="button" onClick={download} disabled={zipping}><Download size={14} /> {zipping ? "Zipping…" : "Download all as ZIP"}</button>
              <button className="button danger" onClick={async () => { if (await askConfirm({ title: "Remove all pictures?", message: `All ${library.assets.length} pictures leave the library. Pictures that use them will go blank.`, confirmLabel: "Remove all", danger: true })) library.clear(); }}><Trash2 size={14} /> Remove all</button>
            </>
          )}
          <span className="spacer" />
          <button className={onPick ? "button" : "button button-primary"} onClick={onClose}>{onPick ? "Cancel" : "Done"}</button>
        </div>
      </div>
    </div>
  );
}
