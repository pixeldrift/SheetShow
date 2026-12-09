import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { DEVICE, LOCATIONS } from "../lib/locations";

const KEY = "sheetshow.saveOptions";
const load = (): { pictures: boolean; shrink: boolean } => { try { return { pictures: true, shrink: true, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return { pictures: true, shrink: true }; } };
const megabytes = (n: number) => (n < 1_000_000 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1_000_000).toFixed(1)} MB`);

/** Saving a project that uses library pictures: one file either way, and the pictures can travel inside it (making it larger). */
export function SaveDialog({ pictureCount, size, fileName, onSave, onCancel }: { pictureCount: number; size: number; fileName: string; onSave: (options: { pictures: boolean; shrink: boolean }, place: string) => void; onCancel: () => void }) {
  const [options, setOptions] = useState(load);
  const [place, setPlace] = useState(DEVICE.id);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(options)); } catch { /* storage unavailable */ } onSave(options, place); };
  return (
    <div className="dialog-scrim" onPointerDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="dialog save-dialog" role="dialog" aria-modal="true" aria-labelledby="save-title">
        <div className="dialog-head">
          <div><h2 id="save-title">Save project</h2><p>One file: <strong>{fileName}</strong>.</p></div>
          <button className="icon-button" aria-label="Cancel" onClick={onCancel}><X size={17} /></button>
        </div>
        <div className="dialog-body">
          <div className="save-places" role="radiogroup" aria-label="Where to save">
            {LOCATIONS.map((l) => (
              <label key={l.id} className={l.available ? "check-row save-option" : "check-row save-option disabled"}>
                <input type="radio" name="save-place" disabled={!l.available} checked={place === l.id} onChange={() => setPlace(l.id)} />
                <span><strong>{l.label}</strong>{!l.available && <em className="soon"> · coming soon</em>}<small>{l.detail}</small></span>
              </label>
            ))}
          </div>
          <label className="check-row save-option">
            <input type="checkbox" checked={options.pictures} onChange={(e) => setOptions({ ...options, pictures: e.target.checked })} />
            <span><strong>Include my pictures</strong><small>{pictureCount} {pictureCount === 1 ? "picture" : "pictures"} in your library, about {megabytes(size)} added to the file. Without them the file is small, and you will need to add the pictures again.</small></span>
          </label>
          <label className={options.pictures ? "check-row save-option" : "check-row save-option disabled"}>
            <input type="checkbox" disabled={!options.pictures} checked={options.shrink} onChange={(e) => setOptions({ ...options, shrink: e.target.checked })} />
            <span><strong>Shrink large pictures</strong><small>Keeps the longest side to 1600 pixels, plenty for printing a label or card, and makes the file much smaller.</small></span>
          </label>
        </div>
        <div className="dialog-foot">
          <span className="spacer" />
          <button className="button" onClick={onCancel}>Cancel</button>
          <button className="button button-primary" onClick={save}>Save</button>
        </div>
      </div>
    </div>
  );
}
