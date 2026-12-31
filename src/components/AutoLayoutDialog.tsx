import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useBetweenPanels } from "../hooks/useBetweenPanels";
import { Copy, ListFilter, Sparkles, X } from "lucide-react";
import type { Sheet } from "../types";
import { fitGrid, spreadGap } from "../lib/placements";
import { NumberField, Pair } from "./Fields";
import { UI } from "../lib/uiColors";

type Order = NonNullable<Sheet["fillOrder"]>;
type Draft = Pick<Sheet, "columns" | "rows" | "gapX" | "gapY" | "marginX" | "marginY"> & { fillOrder: Order; flow: boolean };

/** Cards of different sizes following each other: down the columns, or across rows that are as tall as their tallest card. */
function FlowDiagram({ across, columns, active }: { across: boolean; columns: number; active: boolean }) {
  const cols = Math.min(columns, 4);
  const sizes = [34, 22, 40, 18, 30, 26, 44, 20, 28, 36, 24, 32];
  const boxes = [], pts: string[] = []; // pts: the center of each card in order, for the arrow
  if (!across) {
    const cw = 100 / cols;
    let n = 0;
    for (let c = 0; c < cols; c++) {
      let y = 2;
      for (let k = 0; k < 6; k++, n++) {
        const h = sizes[(n + c * 3) % sizes.length];
        if (y + h > 118) break;
        pts.push(`${c * cw + cw / 2},${y + (h - 2) / 2 + 1}`);
        boxes.push(<g key={`${c}-${k}`}><rect x={c * cw + 2} y={y} width={cw - 4} height={h - 2} rx="3" fill={UI.surface} stroke={UI.lineStrong} />{cw > 14 && <text x={c * cw + 6} y={y + 10} fontSize="9" fontWeight="700" fill={UI.accentEdge}>{n + 1}</text>}</g>);
        y += h;
      }
    }
  } else {
    const cw = 100 / cols;
    let y = 2, n = 0;
    for (let r = 0; r < 4; r++) {
      const hs = Array.from({ length: cols }, (_, c) => sizes[(n + c * 5) % sizes.length]);
      const rowH = Math.min(...[Math.max(...hs) * 0.8]);
      if (y + rowH > 118) break;
      hs.forEach((h, c) => { pts.push(`${c * cw + cw / 2},${y + (Math.min(h * 0.8, rowH) - 2) / 2 + 1}`); boxes.push(<g key={`${r}-${c}`}><rect x={c * cw + 2} y={y} width={cw - 4} height={Math.min(h * 0.8, rowH) - 2} rx="3" fill={UI.surface} stroke={UI.lineStrong} />{cw > 14 && <text x={c * cw + 6} y={y + 10} fontSize="9" fontWeight="700" fill={UI.accentEdge}>{n + c + 1}</text>}</g>); });
      n += cols; y += rowH;
    }
  }
  return (
    <svg viewBox="-4 -4 108 128" width="96" height="114" aria-hidden="true">
      <rect x="-2" y="-2" width="104" height="124" rx="4" fill={UI.canvas} stroke={active ? UI.accentEdge : UI.lineStrong} />
      {boxes}
      <defs><marker id={`flow-${across ? "across" : "down"}`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill={UI.ink2} /></marker></defs>
      <polyline points={pts.join(" ")} fill="none" stroke={UI.ink2} strokeWidth="1.5" strokeDasharray="3 2" markerEnd={`url(#flow-${across ? "across" : "down"})`} opacity=".7" />
    </svg>
  );
}

/** A small sheet with numbered cards and a dashed path showing the order the records take. */
function Diagram({ order, columns, rows, active }: { order: Order; columns: number; rows: number; active: boolean }) {
  const cols = Math.min(columns, 5), rws = Math.min(rows, 5);
  const cw = 100 / cols, ch = 120 / rws;
  const at = (n: number) => (order === "columns" ? { r: n % rws, c: Math.floor(n / rws) } : { r: Math.floor(n / cols), c: n % cols });
  const cells = [], pts: string[] = [];
  for (let n = 0; n < cols * rws; n++) {
    const { r, c } = at(n);
    cells.push(<g key={n}><rect x={c * cw + 2} y={r * ch + 2} width={cw - 4} height={ch - 4} rx="3" fill={UI.surface} stroke={UI.lineStrong} />{cw > 14 && ch > 14 && <text x={c * cw + 6} y={r * ch + 12} fontSize="9" fontWeight="700" fill={UI.accentEdge}>{n + 1}</text>}</g>);
    pts.push(`${c * cw + cw / 2},${r * ch + ch / 2}`);
  }
  const id = `arrow-${order}`;
  return (
    <svg viewBox="-4 -4 108 128" width="96" height="114" aria-hidden="true">
      <rect x="-2" y="-2" width="104" height="124" rx="4" fill={UI.canvas} stroke={active ? UI.accentEdge : UI.lineStrong} />
      {cells}
      <defs><marker id={id} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill={UI.ink2} /></marker></defs>
      <polyline points={pts.join(" ")} fill="none" stroke={UI.ink2} strokeWidth="1.5" strokeDasharray="3 2" markerEnd={`url(#${id})`} opacity=".7" />
    </svg>
  );
}

type Props = {
  sheet: Sheet;
  /** The cards were placed by hand: applying replaces that arrangement. */
  handArranged?: boolean;
  templateWidth: number; templateHeight: number;
  /** Whether every card shows the same record ("same") or each card is the next record ("each"). */
  numbering: "same" | "each" | "custom";
  onNumbering: (mode: "same" | "each") => void;
  /** The templates you have (the choice of a repeating pattern shows only when there is more than one). */
  templates: { id: string; name: string }[];
  onApply: (patch: Partial<Sheet>) => void;
  onFill: (series: { variantId: string; count: number }[], same: boolean) => void;
  onClose: () => void;
};

/** Set up the page without placing anything by hand: the order records fill it, how many columns and rows, the spacing, and how records are numbered. */
export function AutoLayoutDialog({ sheet, handArranged, templateWidth, templateHeight, numbering, onNumbering, templates, onApply, onFill, onClose }: Props) {
  const [d, setD] = useState<Draft>({ columns: sheet.columns, rows: sheet.rows, gapX: sheet.gapX, gapY: sheet.gapY, marginX: sheet.marginX, marginY: sheet.marginY, fillOrder: sheet.fillOrder ?? "rows", flow: !!sheet.flow });
  const [autoX, setAutoX] = useState(false), [autoY, setAutoY] = useState(false);
  const [pattern, setPattern] = useState(false), [counts, setCounts] = useState<Record<string, number>>({}), [sameEvery, setSameEvery] = useState(false);
  const [mode, setMode] = useState<"same" | "each" | null>(numbering === "custom" ? null : numbering);
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [onClose]);
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  /** The gaps in use: typed in, or spread so the cards reach both margins. */
  const eff: Draft = { ...d, gapX: autoX ? spreadGap(sheet.pageWidth - d.marginX * 2, templateWidth, d.columns) : d.gapX, gapY: autoY ? spreadGap(sheet.pageHeight - d.marginY * 2, templateHeight, d.rows) : d.gapY };
  const auto = () => set(fitGrid({ ...sheet, ...d, gapX: autoX ? Math.min(0.1, d.gapX) : d.gapX, gapY: autoY ? Math.min(0.1, d.gapY) : d.gapY }, templateWidth, templateHeight));
  const series = templates.map((t) => ({ variantId: t.id, count: counts[t.id] ?? 1 }));
  const flowOn = d.flow;
  const fits = d.marginX * 2 + d.columns * templateWidth + (d.columns - 1) * eff.gapX <= sheet.pageWidth + 0.001 && d.marginY * 2 + d.rows * templateHeight + (d.rows - 1) * eff.gapY <= sheet.pageHeight + 0.001;
  const apply = () => { onApply(eff); if (mode && !flowOn) onNumbering(mode); if (pattern && series.some((x) => x.count > 0)) onFill(series, sameEvery); onClose(); };
  const orders: { order: Order; title: string; text: string }[] = [
    { order: "rows", title: "Row first", text: "Left to right, then the next row down." },
    { order: "columns", title: "Column first", text: "Top to bottom, then the next column over." },
  ];
  const between = useBetweenPanels();
  return createPortal(
    <div className="dialog-scrim" style={between} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dialog auto-layout-dialog" role="dialog" aria-modal="true" aria-labelledby="auto-title">
        <div className="dialog-head">
          <div><h2 id="auto-title">Auto layout</h2><p>Automatically fill the page with as many items as will fit, and continue onto new sheets when full.</p></div>
          <button className="icon-button" aria-label="Close" onClick={onClose}><X size={17} /></button>
        </div>
        <div className="dialog-body" data-scroll>
          {handArranged && <p className="hint warn first">This page is arranged by hand. Applying a layout replaces that arrangement.</p>}
          <h3 className="auto-heading">Order</h3>
          <div className="auto-options">
            {orders.map((o) => (
              <button key={o.order} className={!d.flow && d.fillOrder === o.order ? "auto-option active" : "auto-option"} aria-pressed={!d.flow && d.fillOrder === o.order} onClick={() => set({ fillOrder: o.order, flow: false })}>
                <Diagram order={o.order} columns={d.columns} rows={d.rows} active={!d.flow && d.fillOrder === o.order} />
                <strong>{o.title}</strong><span>{o.text}</span>
              </button>
            ))}
            {([["columns", "Flow down", "Each card takes the height its record needs and goes under the one before. Best when the template's height follows its content."], ["rows", "Flow across", "Each card takes the width its record needs, and a row is as tall as its tallest card. Best when the width follows its content."]] as const).map(([order, title, text]) => (
              <button key={order} className={d.flow && d.fillOrder === order ? "auto-option active" : "auto-option"} aria-pressed={d.flow && d.fillOrder === order} onClick={() => set({ flow: true, fillOrder: order })}>
                <FlowDiagram across={order === "rows"} columns={d.columns} active={d.flow && d.fillOrder === order} />
                <strong>{title}</strong><span>{text}</span>
              </button>
            ))}
          </div>
          <h3 className="auto-heading">{flowOn ? "Columns" : "Columns and rows"}</h3>
          <button className="button wide" onClick={auto}><Sparkles size={14} /> Auto: fit as many as possible</button>
          <div className="two-col">
            <Pair label="Columns"><NumberField value={d.columns} min={1} max={20} step={1} places={0} onChange={(n) => set({ columns: Math.round(n) })} /></Pair>
            {!flowOn && <Pair label="Rows"><NumberField value={d.rows} min={1} max={30} step={1} places={0} onChange={(n) => set({ rows: Math.round(n) })} /></Pair>}
            <Pair label="Space between columns"><NumberField value={eff.gapX} min={0} unit="in" onChange={(n) => { setAutoX(false); set({ gapX: n }); }} /></Pair>
            <Pair label="Space between rows"><NumberField value={eff.gapY} min={0} unit="in" onChange={(n) => { setAutoY(false); set({ gapY: n }); }} /></Pair>
            <Pair label="Left margin"><NumberField value={d.marginX} min={0} unit="in" onChange={(n) => set({ marginX: n })} /></Pair>
            <Pair label="Top margin"><NumberField value={d.marginY} min={0} unit="in" onChange={(n) => set({ marginY: n })} /></Pair>
          </div>
          <div className="auto-checks">
            <label className="check-row"><input type="checkbox" checked={autoX} onChange={(e) => setAutoX(e.target.checked)} /><span>Space the columns evenly across the page</span></label>
            <label className="check-row"><input type="checkbox" checked={autoY} onChange={(e) => setAutoY(e.target.checked)} /><span>Space the rows evenly down the page</span></label>
          </div>
          <p className={fits || flowOn ? "hint" : "hint warn"}>{flowOn ? "The number of cards per sheet depends on how tall each record is." : fits ? `${d.columns * d.rows} cards per sheet.` : `${d.columns * d.rows} cards per sheet, but they don't all fit on the page. Press Auto, or reduce the spacing.`}</p>
          {!flowOn && <><h3 className="auto-heading">Records on each sheet</h3>
          <div className="mode-options">
            <button className={mode === "each" ? "mode-option active" : "mode-option"} onClick={() => setMode("each")}><ListFilter size={15} /><span><strong>Each card a new record</strong><small>Numbers the cards 1, 2, 3… in the order above</small></span></button>
            <button className={mode === "same" ? "mode-option active" : "mode-option"} onClick={() => setMode("same")}><Copy size={15} /><span><strong>One record per sheet</strong><small>Every card on a sheet shows the same record</small></span></button>
          </div></>}
          {templates.length > 1 && (
            <>
              <h3 className="auto-heading">Templates on the sheet</h3>
              <div className="mode-options">
                <button className={!pattern ? "mode-option active" : "mode-option"} onClick={() => setPattern(false)}><ListFilter size={15} /><span><strong>By each record's rules</strong><small>Alternating templates picks the design for every record</small></span></button>
                <button className={pattern ? "mode-option active" : "mode-option"} onClick={() => setPattern(true)}><Copy size={15} /><span><strong>Repeat a pattern</strong><small>For example two of A, then one of B, across the sheet</small></span></button>
              </div>
              {pattern && (
                <>
                  {templates.map((t, i) => <Pair key={t.id} label={`${String.fromCharCode(65 + i)} · ${t.name}`}><NumberField value={counts[t.id] ?? 1} min={0} max={99} step={1} places={0} onChange={(n) => setCounts({ ...counts, [t.id]: Math.max(0, Math.round(n)) })} /></Pair>)}
                  <label className="check-row"><input type="checkbox" checked={sameEvery} onChange={(e) => setSameEvery(e.target.checked)} /><span>Every sheet is the same (no data needed)</span></label>
                </>
              )}
            </>
          )}
          <p className="hint">This sets the page up once. Move any card afterward and the page becomes a hand-arranged one.</p>
        </div>
        <div className="dialog-foot">
          <span className="spacer" />
          <button className="button" onClick={onClose}>Cancel</button>
          <button className="button primary" onClick={apply}>Apply layout</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
