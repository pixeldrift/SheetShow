import { askConfirm } from "../lib/ask";
import { useEffect, useMemo, useState } from "react";
import { Database, Download, Folder, FolderPlus, Pencil, Search, Trash2, X } from "lucide-react";
import type { Asset } from "../types";
import type { ImageLibrary, ImportReport } from "../hooks/useImageLibrary";
import { incomingFromDrop, type Incoming } from "../lib/importImages";
import { DropZone } from "./DropZone";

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
const SIZES: { id: Size; label: string; px: number }[] = [{ id: "s", label: "Small", px: 72 }, { id: "m", label: "Medium", px: 108 }, { id: "l", label: "Large", px: 172 }];
const folderOf = (path: string) => (path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "");
const formatBytes = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

/** The shared image library: add (drop / browse / folder / zip), browse, remove, download everything as a zip. */
export function ImageLibraryDialog({ library, onPick, title = "Image library", onInsertDataDriven, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [report, setReport] = useState<ImportReport | null>(null);
  const [zipping, setZipping] = useState(false);
  const [size, setSize] = useState<Size>(() => (localStorage.getItem("sheetshow.libSize") as Size) || "m");
  const [folder, setFolder] = useState<string | null>(null); // null = every picture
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

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const inFolder = folder === null ? library.assets : library.assets.filter((a) => folderOf(a.path) === folder);
    return q ? inFolder.filter((a) => a.path.toLowerCase().includes(q)) : inFolder;
  }, [library.assets, query, folder]);
  const folders = useMemo(() => [...new Set(library.assets.map((a) => folderOf(a.path)).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [library.assets]);
  const hasTop = library.assets.some((a) => !folderOf(a.path));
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
                  <div className="segmented" role="group" aria-label="Thumbnail size">
                    {SIZES.map((z) => <button key={z.id} className={size === z.id ? "active" : ""} aria-pressed={size === z.id} onClick={() => setSize(z.id)}>{z.label}</button>)}
                  </div>
                </div>
                {folders.length > 0 && (
                  <div className="folder-chips" role="group" aria-label="Folders">
                    <button className={folder === null ? "chip active" : "chip"} onClick={() => setFolder(null)}>All</button>
                    {hasTop && folders.length > 0 && <button className={folder === "" ? "chip active" : "chip"} onClick={() => setFolder("")}>Not in a folder</button>}
                    {folders.map((f) => <button key={f} className={folder === f ? "chip active" : "chip"} onClick={() => setFolder(f)}><Folder size={12} /> {f}</button>)}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="library-scroll" data-scroll style={{ "--thumb": `${SIZES.find((z) => z.id === size)!.px}px` } as React.CSSProperties}>
            {library.assets.length > 0 && (
              <div className="thumb-grid">
                {shown.map((asset) => (
                  <div key={asset.id} className="thumb-card">
                    <button className="thumb" title={onPick ? `Use ${asset.path}` : asset.path} onClick={() => onPick?.(asset)} disabled={!onPick} aria-label={onPick ? `Use ${asset.path}` : asset.path}>
                      <img src={library.urlFor(asset.id)} alt="" loading="lazy" draggable={false} />
                    </button>
                    <span className="thumb-name" title={asset.path}>{asset.name}</span>
                    <button className="thumb-edit" aria-label={`Rename or move ${asset.name}`} title="Rename or move to a folder" onClick={() => (editing === asset.id ? setEditing(null) : startEdit(asset))}><Pencil size={12} /></button>
                    <button className="thumb-remove" aria-label={`Remove ${asset.name}`} title="Remove from library" onClick={() => library.remove(asset.id)}><X size={12} /></button>
                  </div>
                ))}
                {!shown.length && <p className="empty-note">{query ? `No pictures match “${query}”.` : "No pictures in this folder."}</p>}
              </div>
            )}
          </div>
          <datalist id="library-folders">{folders.map((f) => <option key={f} value={f} />)}</datalist>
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
          <button className="button button-primary" onClick={onClose}>{onPick ? "Cancel" : "Done"}</button>
        </div>
      </div>
    </div>
  );
}
