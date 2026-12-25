import { useEffect } from "react";
import { X } from "lucide-react";
import type { Sheet } from "../types";

type Order = NonNullable<Sheet["fillOrder"]>;

/** A small sheet with numbered cards and arrows showing the path the records take. */
function Diagram({ order, columns, rows }: { order: Order; columns: number; rows: number }) {
  const cols = Math.min(columns, 4), rws = Math.min(rows, 4);
  const cw = 100 / cols, ch = 120 / rws;
  const cells = [];
  for (let r = 0; r < rws; r++) for (let c = 0; c < cols; c++) {
    const n = order === "columns" ? c * rws + r + 1 : r * cols + c + 1;
    cells.push(<g key={`${r}-${c}`}><rect x={c * cw + 3} y={r * ch + 3} width={cw - 6} height={ch - 6} rx="3" fill="#fff" stroke="#d6dad4" /><text x={c * cw + cw / 2} y={r * ch + ch / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#e28b55">{n}</text></g>);
  }
  // The path: through the centers of the cards in fill order.
  const pts: string[] = [];
  const total = cols * rws;
  for (let n = 0; n < total; n++) {
    const r = order === "columns" ? n % rws : Math.floor(n / cols), c = order === "columns" ? Math.floor(n / rws) : n % cols;
    pts.push(`${c * cw + cw / 2},${r * ch + ch / 2 + 14}`);
  }
  return (
    <svg viewBox="-4 -4 108 128" width="108" height="128" aria-hidden="true">
      <rect x="-2" y="-2" width="104" height="124" rx="4" fill="#faf8f4" stroke="#d6dad4" />
      {cells}
      <polyline points={pts.join(" ")} fill="none" stroke="#3f4d45" strokeWidth="1.5" strokeDasharray="3 2" markerEnd="url(#autoArrow)" opacity=".7" />
      <defs><marker id="autoArrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#3f4d45" /></marker></defs>
    </svg>
  );
}

/** Choose how records fill the page: across the rows first, or down the columns first. */
export function AutoLayoutDialog({ sheet, onChoose, onClose }: { sheet: Sheet; onChoose: (order: Order) => void; onClose: () => void }) {
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [onClose]);
  const current = sheet.fillOrder ?? "rows";
  const options: { order: Order; title: string; text: string }[] = [
    { order: "rows", title: "Row first", text: "Left to right, then the next row down." },
    { order: "columns", title: "Column first", text: "Top to bottom, then the next column over." },
  ];
  return (
    <div className="dialog-scrim" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dialog auto-layout-dialog" role="dialog" aria-modal="true" aria-labelledby="auto-title">
        <div className="dialog-head">
          <div><h2 id="auto-title">Auto layout</h2><p>Choose the order the records are placed on each sheet. The dashed line shows the path.</p></div>
          <button className="icon-button" aria-label="Close" onClick={onClose}><X size={17} /></button>
        </div>
        <div className="dialog-body auto-options">
          {options.map((o) => (
            <button key={o.order} className={current === o.order ? "auto-option active" : "auto-option"} aria-pressed={current === o.order} onClick={() => { onChoose(o.order); onClose(); }}>
              <Diagram order={o.order} columns={sheet.columns} rows={sheet.rows} />
              <strong>{o.title}</strong><span>{o.text}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
