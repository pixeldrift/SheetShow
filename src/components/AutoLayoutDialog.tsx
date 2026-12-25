import { useEffect, useState } from "react";
import { Copy, ListFilter, Sparkles, X } from "lucide-react";
import type { Sheet } from "../types";
import { fitGrid } from "../lib/placements";
import { NumberField, Pair } from "./Fields";

type Order = NonNullable<Sheet["fillOrder"]>;
type Draft = Pick<Sheet, "columns" | "rows" | "gapX" | "gapY" | "marginX" | "marginY"> & { fillOrder: Order };

/** A small sheet with numbered cards and a dashed path showing the order the records take. */
function Diagram({ order, columns, rows, active }: { order: Order; columns: number; rows: number; active: boolean }) {
  const cols = Math.min(columns, 5), rws = Math.min(rows, 5);
  const cw = 100 / cols, ch = 120 / rws;
  const at = (n: number) => (order === "columns" ? { r: n % rws, c: Math.floor(n / rws) } : { r: Math.floor(n / cols), c: n % cols });
  const cells = [], pts: string[] = [];
  for (let n = 0; n < cols * rws; n++) {
    const { r, c } = at(n);
    cells.push(<g key={n}><rect x={c * cw + 2} y={r * ch + 2} width={cw - 4} height={ch - 4} rx="3" fill="#fff" stroke="#d6dad4" />{cw > 14 && ch > 14 && <text x={c * cw + cw / 2} y={r * ch + ch / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#e28b55">{n + 1}</text>}</g>);
    pts.push(`${c * cw + cw / 2},${r * ch + ch / 2 + 12}`);
  }
  const id = `arrow-${order}`;
  return (
    <svg viewBox="-4 -4 108 128" width="96" height="114" aria-hidden="true">
      <rect x="-2" y="-2" width="104" height="124" rx="4" fill="#faf8f4" stroke={active ? "#e28b55" : "#d6dad4"} />
      {cells}
      <defs><marker id={id} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#3f4d45" /></marker></defs>
      <polyline points={pts.join(" ")} fill="none" stroke="#3f4d45" strokeWidth="1.5" strokeDasharray="3 2" markerEnd={`url(#${id})`} opacity=".7" />
    </svg>
  );
}

type Props = {
  sheet: Sheet;
  templateWidth: number; templateHeight: number;
  /** Whether every card shows the same record ("same") or each card is the next record ("each"). */
  numbering: "same" | "each" | "custom";
  onNumbering: (mode: "same" | "each") => void;
  onApply: (patch: Partial<Sheet>) => void;
  onClose: () => void;
};

/** Set up the page without placing anything by hand: the order records fill it, how many columns and rows, the spacing, and how records are numbered. */
export function AutoLayoutDialog({ sheet, templateWidth, templateHeight, numbering, onNumbering, onApply, onClose }: Props) {
  const [d, setD] = useState<Draft>({ columns: sheet.columns, rows: sheet.rows, gapX: sheet.gapX, gapY: sheet.gapY, marginX: sheet.marginX, marginY: sheet.marginY, fillOrder: sheet.fillOrder ?? "rows" });
  const [mode, setMode] = useState<"same" | "each" | null>(numbering === "custom" ? null : numbering);
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [onClose]);
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const auto = () => set(fitGrid({ ...sheet, ...d }, templateWidth, templateHeight));
  const fits = d.marginX * 2 + d.columns * templateWidth + (d.columns - 1) * d.gapX <= sheet.pageWidth + 0.001 && d.marginY * 2 + d.rows * templateHeight + (d.rows - 1) * d.gapY <= sheet.pageHeight + 0.001;
  const apply = () => { onApply(d); if (mode) onNumbering(mode); onClose(); };
  const orders: { order: Order; title: string; text: string }[] = [
    { order: "rows", title: "Row first", text: "Left to right, then the next row down." },
    { order: "columns", title: "Column first", text: "Top to bottom, then the next column over." },
  ];
  return (
    <div className="dialog-scrim" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dialog auto-layout-dialog" role="dialog" aria-modal="true" aria-labelledby="auto-title">
        <div className="dialog-head">
          <div><h2 id="auto-title">Auto layout</h2><p>Fill the page with your cards in order, with nothing to position by hand.</p></div>
          <button className="icon-button" aria-label="Close" onClick={onClose}><X size={17} /></button>
        </div>
        <div className="dialog-body" data-scroll>
          <h3 className="auto-heading">Order</h3>
          <div className="auto-options">
            {orders.map((o) => (
              <button key={o.order} className={d.fillOrder === o.order ? "auto-option active" : "auto-option"} aria-pressed={d.fillOrder === o.order} onClick={() => set({ fillOrder: o.order })}>
                <Diagram order={o.order} columns={d.columns} rows={d.rows} active={d.fillOrder === o.order} />
                <strong>{o.title}</strong><span>{o.text}</span>
              </button>
            ))}
          </div>
          <h3 className="auto-heading">Columns and rows</h3>
          <button className="button wide" onClick={auto}><Sparkles size={14} /> Auto: fit as many as possible</button>
          <div className="two-col">
            <Pair label="Columns"><NumberField value={d.columns} min={1} max={20} step={1} places={0} onChange={(n) => set({ columns: Math.round(n) })} /></Pair>
            <Pair label="Rows"><NumberField value={d.rows} min={1} max={30} step={1} places={0} onChange={(n) => set({ rows: Math.round(n) })} /></Pair>
            <Pair label="Space between (across)"><NumberField value={d.gapX} min={0} unit="in" onChange={(n) => set({ gapX: n })} /></Pair>
            <Pair label="Space between (down)"><NumberField value={d.gapY} min={0} unit="in" onChange={(n) => set({ gapY: n })} /></Pair>
            <Pair label="Left margin"><NumberField value={d.marginX} min={0} unit="in" onChange={(n) => set({ marginX: n })} /></Pair>
            <Pair label="Top margin"><NumberField value={d.marginY} min={0} unit="in" onChange={(n) => set({ marginY: n })} /></Pair>
          </div>
          <p className={fits ? "hint" : "hint warn"}>{fits ? `${d.columns * d.rows} cards per sheet.` : `${d.columns * d.rows} cards per sheet, but they don't all fit on the page. Press Auto, or reduce the spacing.`}</p>
          <h3 className="auto-heading">Records on each sheet</h3>
          <div className="mode-options">
            <button className={mode === "each" ? "mode-option active" : "mode-option"} onClick={() => setMode("each")}><ListFilter size={15} /><span><strong>Each card a new record</strong><small>Numbers the cards 1, 2, 3… in the order above</small></span></button>
            <button className={mode === "same" ? "mode-option active" : "mode-option"} onClick={() => setMode("same")}><Copy size={15} /><span><strong>One record per sheet</strong><small>Every card on a sheet shows the same record</small></span></button>
          </div>
          <p className="hint">Other patterns (every second record, a set of templates repeated down the page) are under Record numbering and Repeat templates on the sheet in the page properties.</p>
        </div>
        <div className="dialog-foot">
          <span className="spacer" />
          <button className="button" onClick={onClose}>Cancel</button>
          <button className="button primary" onClick={apply}>Apply layout</button>
        </div>
      </div>
    </div>
  );
}
