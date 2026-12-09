import { useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

export type VariantTab = { id: string; label: string; title: string };

/**
 * The tabs along the top of the canvas (templates, or page designs). A few show as chips; once there are more than will fit
 * (more than three on a phone, more than eight anywhere) they fold into one menu showing the current one, so they stay easy to hit.
 * `children` is the "+" button that adds another.
 */
export function VariantBar({ tabs, activeId, onPick, label, children }: { tabs: VariantTab[]; activeId: string; onPick: (id: string) => void; label: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const active = tabs.find((t) => t.id === activeId) ?? tabs[0];
  const at = Math.max(0, tabs.findIndex((t) => t.id === activeId));
  const step = (d: number) => { const next = tabs[at + d]; if (next) onPick(next.id); };
  const cls = `variant-bar${tabs.length > 3 ? " many" : ""}${tabs.length > 8 ? " lots" : ""}`;
  return (
    <div className={cls} data-no-pan>
      {tabs.length > 1 && <button className="variant-step" aria-label={`Previous ${label.toLowerCase()}`} title="Previous" disabled={at === 0} onClick={() => step(-1)}><ChevronLeft size={14} /></button>}
      <div className="chips" role="tablist" aria-label={label}>
        {tabs.map((t) => <button key={t.id} role="tab" aria-selected={t.id === activeId} className={t.id === activeId ? "variant-chip active" : "variant-chip"} onClick={() => onPick(t.id)} title={t.title}>{t.label}</button>)}
      </div>
      {tabs.length > 3 && (
        <div className="drop">
          <button className="variant-chip active drop-button" aria-haspopup="menu" aria-expanded={open} aria-label={`${label}: ${active?.label ?? ""}. Choose another`} onClick={() => setOpen((o) => !o)}>{active?.label}<ChevronDown size={12} /></button>
          {open && (
            <>
              <div className="menu-scrim" onClick={() => setOpen(false)} />
              <div className="menu variant-menu" role="menu">
                {tabs.map((t) => <button key={t.id} role="menuitemradio" aria-checked={t.id === activeId} onClick={() => { setOpen(false); onPick(t.id); }}>{t.id === activeId ? <Check size={14} /> : <span className="check-gap" />} {t.label}</button>)}
              </div>
            </>
          )}
        </div>
      )}
      {tabs.length > 1 && <button className="variant-step" aria-label={`Next ${label.toLowerCase()}`} title="Next" disabled={at === tabs.length - 1} onClick={() => step(1)}><ChevronRight size={14} /></button>}
      {children}
    </div>
  );
}
