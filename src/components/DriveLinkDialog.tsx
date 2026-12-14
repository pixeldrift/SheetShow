import { useEffect, useState } from "react";
import { FileText, Folder, X } from "lucide-react";
import { openShared, parseDriveLink, sharedInfo, type SharedEntry } from "../lib/drive";

/** Open a project from a Google Drive link anyone with the link can read (no sign-in). A folder link shows the projects inside it. */
export function DriveLinkDialog({ initial, onOpen, onCancel }: { initial?: string; onOpen: (file: File) => void; onCancel: () => void }) {
  const [text, setText] = useState(initial ?? "");
  const [found, setFound] = useState<{ folder: boolean; name: string; entries: SharedEntry[] } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const look = async (value = text) => {
    setError(""); setFound(null);
    const link = parseDriveLink(value);
    if (!link) { setError("That doesn't look like a Google Drive link. Paste the share link for a file or folder."); return; }
    setBusy("look");
    try { setFound(await sharedInfo(link)); } catch (e) { setError(e instanceof Error ? e.message : "That link couldn't be opened."); }
    setBusy("");
  };
  useEffect(() => { if (initial) void look(initial); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  const choose = async (entry: SharedEntry) => {
    setBusy(entry.id); setError("");
    try { onOpen(await openShared(entry)); } catch (e) { setError(e instanceof Error ? e.message : "That file couldn't be downloaded."); setBusy(""); }
  };
  return (
    <div className="dialog-scrim" onPointerDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="dialog save-dialog" role="dialog" aria-modal="true" aria-labelledby="link-title">
        <div className="dialog-head">
          <div><h2 id="link-title">Open from a Drive link</h2><p>A project shared as “anyone with the link”. No sign-in needed.</p></div>
          <button className="icon-button" aria-label="Cancel" onClick={onCancel}><X size={17} /></button>
        </div>
        <div className="dialog-body">
          <input className="text-input" value={text} placeholder="https://drive.google.com/file/d/…" aria-label="Google Drive link" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void look(); }} />
          <button className="button wide" disabled={!text.trim() || busy === "look"} onClick={() => look()}>{busy === "look" ? "Looking…" : "Look up link"}</button>
          {error && <p className="warning">{error}</p>}
          {found && (
            <>
              <p className="hint">{found.folder ? <><Folder size={13} /> <strong>{found.name}</strong>: {found.entries.length ? "pick a project." : "no .sheetshow projects in this folder."}</> : <><FileText size={13} /> <strong>{found.name}</strong></>}</p>
              <div className="drive-list">
                {found.entries.map((f) => <button key={f.id} className="button wide drive-row" disabled={!!busy} onClick={() => choose(f)}><FileText size={15} /> <span><strong>{f.name.replace(/\.sheetshow$/i, "")}</strong><small>{busy === f.id ? "Opening…" : "Open this project"}</small></span></button>)}
              </div>
              <p className="hint">Opening replaces your current project, so save it first if you want to keep it.</p>
            </>
          )}
        </div>
        <div className="dialog-foot"><span className="spacer" /><button className="button" onClick={onCancel}>Close</button></div>
      </div>
    </div>
  );
}
