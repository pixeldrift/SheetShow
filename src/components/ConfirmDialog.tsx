import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

type Props = {
  title: string; message: string; confirmLabel: string; /** Marks the action as destructive (red) rather than the primary orange. */ danger?: boolean;
  onConfirm: () => void; onCancel: () => void;
};

/** SheetShow's own "are you sure?" box, in place of the browser's. */
export function ConfirmDialog({ title, message, confirmLabel, danger, onConfirm, onCancel }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  return createPortal(
    <div className="dialog-scrim" onPointerDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="dialog confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-text" style={{ width: "min(400px, 100%)" }}>
        <div className="dialog-head">
          <div><h2 id="confirm-title">{title}</h2><p id="confirm-text" style={{ whiteSpace: "pre-line" }}>{message}</p></div>
          <button className="icon-button" aria-label="Close" onClick={onCancel}><X size={17} /></button>
        </div>
        <div className="dialog-foot">
          <button className="button" onClick={onCancel}>Cancel</button>
          <button className={danger ? "button danger" : "button button-primary"} autoFocus onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
