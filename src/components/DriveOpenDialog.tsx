import { useEffect, useState } from "react";
import { Cloud, LogOut, X } from "lucide-react";
import { driveSignOut, listDriveProjects, openFromDrive, type DriveFile } from "../lib/drive";

const when = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : d.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }); };

/** Pick one of the projects SheetShow saved to your Google Drive and open it. */
export function DriveOpenDialog({ onOpen, onCancel }: { onOpen: (file: File) => void; onCancel: () => void }) {
  const [files, setFiles] = useState<DriveFile[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const load = () => { setError(""); setFiles(null); listDriveProjects().then(setFiles, (e) => { setError(e instanceof Error ? e.message : "Couldn't reach Google Drive."); setFiles([]); }); };
  useEffect(load, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  const choose = async (f: DriveFile) => {
    setBusy(f.id); setError("");
    try { onOpen(await openFromDrive(f)); } catch (e) { setError(e instanceof Error ? e.message : "That project couldn't be downloaded."); setBusy(""); }
  };
  return (
    <div className="dialog-scrim" onPointerDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="dialog save-dialog" role="dialog" aria-modal="true" aria-labelledby="drive-title">
        <div className="dialog-head">
          <div><h2 id="drive-title">Open from Google Drive</h2><p>Projects you saved from SheetShow.</p></div>
          <button className="icon-button" aria-label="Cancel" onClick={onCancel}><X size={17} /></button>
        </div>
        <div className="dialog-body">
          {files === null && <p className="hint first">Loading your projects…</p>}
          {error && <p className="warning">{error}</p>}
          {files && !files.length && !error && <p className="hint first">Nothing saved yet. Use <strong>Save to Google Drive</strong> in the project menu.</p>}
          <div className="drive-list">
            {files?.map((f) => (
              <button key={f.id} className="button wide drive-row" disabled={!!busy} onClick={() => choose(f)}>
                <Cloud size={15} /> <span><strong>{f.name.replace(/\.sheetshow$/, "")}</strong><small>{busy === f.id ? "Opening…" : when(f.modifiedTime)}</small></span>
              </button>
            ))}
          </div>
        </div>
        <div className="dialog-foot">
          <button className="button" onClick={() => { driveSignOut(); onCancel(); }}><LogOut size={14} /> Disconnect Google</button>
          <span className="spacer" />
          <button className="button" onClick={onCancel}>Close</button>
        </div>
      </div>
    </div>
  );
}
