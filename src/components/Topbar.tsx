import { driveLinksConfigured as linksOn } from "../lib/drive";
import { GOOGLE_DRIVE as drive } from "../lib/locations";
import { useRef, useState } from "react";
import { Cloud, FileDown, ChevronDown, CircleHelp, Download, FilePlus, FileText, Files, FolderOpen, LayoutTemplate, Printer, Table2 } from "lucide-react";
import type { Workspace } from "../types";
import { Logo } from "./Logo";
import { ConfirmDialog } from "./ConfirmDialog";

type Tab = Workspace | "data" | "output";
type Props = {
  workspace: Tab; onWorkspace: (tab: Tab) => void; onPrint: (asPdf?: boolean) => void; onHelp: () => void;
  name: string; onName: (name: string) => void; saveState: "saved" | "error";
  onNew: () => void; onGallery: () => void; onOpen: (file: File) => void; onSave: () => void; onSaveDrive: () => void; onOpenDrive: () => void; onOpenLink: () => void;
};

export function Topbar({ workspace, onWorkspace, onPrint, onHelp, name, onName, saveState, onNew, onGallery, onOpen, onSave, onSaveDrive, onOpenDrive, onOpenLink }: Props) {
  const [menu, setMenu] = useState(false);
  const [askNew, setAskNew] = useState(false);
  const openRef = useRef<HTMLInputElement>(null);
  const tab = (id: Tab, label: string, title: string, icon: React.ReactNode) => (
    <button role="tab" aria-selected={workspace === id} className={`tab-${id}${workspace === id ? " active" : ""}`} onClick={() => onWorkspace(id)} title={title}>{icon}<span>{label}</span></button>
  );
  return (
    <header className="topbar">
      <div className="brand">
        <Logo size={36} />
        <div className="brand-name">Sheet<span>Show</span></div>
      </div>
      <div className="topbar-center">
        {/* The project is a menu (New, Open, Save…), so it looks like one and sits apart from the three views. */}
        <div className="project-pill">
          <button className="pill-button" aria-label="Project menu" aria-haspopup="menu" aria-expanded={menu} title="Project menu: new, open, save, templates" onClick={() => setMenu((m) => !m)}><FileText size={15} /></button>
          <input className="title-input" value={name} onChange={(e) => onName(e.target.value)} aria-label="Project name" spellCheck={false} />
          <span className={saveState === "saved" ? "save-dot" : "save-dot error"} title={saveState === "saved" ? "Saved in this browser" : "Couldn’t save in this browser — use Save to file"} />
          <button className="pill-button caret" aria-label="Open project menu" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><ChevronDown size={14} /></button>
          {menu && (
            <>
              <div className="menu-scrim" onClick={() => setMenu(false)} />
              <div className="menu" role="menu">
                {/* Three groups: make a project, open one, save one. */}
                <button role="menuitem" onClick={() => { setMenu(false); onGallery(); }}><LayoutTemplate size={15} /> New from template…</button>
                <button role="menuitem" onClick={() => { setMenu(false); setAskNew(true); }}><FilePlus size={15} /> New blank project</button>
                <div className="menu-sep" role="separator" />
                <button role="menuitem" onClick={() => { setMenu(false); openRef.current?.click(); }}><FolderOpen size={15} /> Open from file…</button>
                {drive.available && <button role="menuitem" onClick={() => { setMenu(false); onOpenDrive(); }}><Cloud size={15} /> Open from Google Drive…</button>}
                {linksOn()
                  ? <button role="menuitem" onClick={() => { setMenu(false); onOpenLink(); }}><Cloud size={15} /> Open from a Drive link…</button>
                  : <button role="menuitem" disabled title="Needs a Google API key when SheetShow is built. See docs/google-drive.md."><Cloud size={15} /> <span>Drive link</span> <small>not set up</small></button>}
                <div className="menu-sep" role="separator" />
                <button role="menuitem" onClick={() => { setMenu(false); onSave(); }}><Download size={15} /> Save to file</button>
                {drive.available
                  ? <button role="menuitem" onClick={() => { setMenu(false); onSaveDrive(); }}><Cloud size={15} /> Save to Google Drive</button>
                  : <button role="menuitem" disabled title="Needs a Google client ID when SheetShow is built. See docs/google-drive.md."><Cloud size={15} /> <span>Google Drive</span> <small>not set up</small></button>}
                <div className="menu-sep" role="separator" />
                <button role="menuitem" onClick={() => { setMenu(false); onHelp(); }}><CircleHelp size={15} /> Help and guides</button>
              </div>
            </>
          )}
          <input ref={openRef} type="file" accept=".sheetshow,.json,.zip,application/json,application/zip" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onOpen(f); e.target.value = ""; }} />
        </div>
        <span className="topbar-divider" aria-hidden="true" />
        <div className="workspace-tabs" role="tablist" aria-label="Views">
          {tab("data", "Data", "Your records, as an editable table", <Table2 size={19} />)}
          {tab("template", "Template", "Design one label, card or badge", (
            <svg className="template-tab-icon" viewBox="0 0 48 32" aria-hidden="true"><rect x="2.5" y="2.5" width="43" height="27" rx="2.5" /><path d="M9 2.5v5M39 2.5v5M9 24.5v5M39 24.5v5M2.5 10h5M2.5 22h5M40.5 10h5M40.5 22h5" /></svg>
          ))}
          {tab("layout", "Page layout", "Arrange copies on the sheet and print", (
            <svg className="page-tab-icon" viewBox="0 0 32 40" aria-hidden="true"><rect x="2" y="1.5" width="28" height="37" rx="1.5" /><rect x="6" y="6" width="9" height="6" /><rect x="17" y="6" width="9" height="6" /><rect x="6" y="15" width="9" height="6" /><rect x="17" y="15" width="9" height="6" /><rect x="6" y="24" width="9" height="6" /><rect x="17" y="24" width="9" height="6" /></svg>
          ))}
          {tab("output", "Output", "Everything that will print, together: every sheet, ready to check", <Files size={19} />)}
        </div>
      </div>
      <div className="top-actions">
        <button className="icon-button help-btn" title="Help: how to use SheetShow" aria-label="Help" onClick={onHelp}><CircleHelp size={17} /></button>
        <button className="button pdf-btn" onClick={() => onPrint(true)} title="Save all sheets as a picture PDF: every page is a 200 dpi image, so the text is not selectable. For a true PDF, use Print and choose Save as PDF." aria-label="Save a picture PDF (images, not selectable text)"><FileDown size={16} /><span>Picture PDF</span></button>
        <button className="button button-primary" onClick={() => onPrint()} title="Print all sheets"><Printer size={16} /><span>Print</span></button>
      </div>
    {askNew && <ConfirmDialog title="Start a new blank project?" message="Unsaved changes in this browser will be replaced." confirmLabel="New blank project" onConfirm={() => { setAskNew(false); onNew(); }} onCancel={() => setAskNew(false)} />}
    </header>
  );
}
