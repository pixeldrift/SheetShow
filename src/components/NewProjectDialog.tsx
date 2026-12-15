import { useEffect, useMemo, useState } from "react";
import { Check, Lock, RotateCw, Search, Unlock, X } from "lucide-react";
import type { LabelPreset, Sheet } from "../types";
import { averyPresets } from "../lib/data";
import { PAPER_SIZES, customSheet, paperLabel, paperMatch, sizeText, stockSheet, wholePage, type Paper } from "../lib/papers";
import { NumberField, Pair } from "./Fields";

type Choice = { kind: "paper"; paper: Paper } | { kind: "stock"; preset: LabelPreset } | { kind: "custom" };

type Props = {
  /** The page layout to build on (cropmarks and so on are carried over). */
  baseSheet: Sheet;
  onCreate: (template: { width: number; height: number }, sheet: Sheet) => void;
  onCancel: () => void;
};

/** Asks how big the new design is: a paper size, a label or card stock, or your own numbers. Typing a number turns the choice into Custom (or the paper it happens to match). */
export function NewProjectDialog({ baseSheet, onCreate, onCancel }: Props) {
  const letter = PAPER_SIZES.find((p) => p.id === "letter") ?? PAPER_SIZES[0];
  const [width, setWidth] = useState(letter.width);
  const [height, setHeight] = useState(letter.height);
  const [choice, setChoice] = useState<Choice>({ kind: "paper", paper: letter });
  const [locked, setLocked] = useState(false);
  const [query, setQuery] = useState("");
  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); }; window.addEventListener("keydown", esc); return () => window.removeEventListener("keydown", esc); }, [onCancel]);

  const pickPaper = (paper: Paper) => { setChoice({ kind: "paper", paper }); setWidth(paper.width); setHeight(paper.height); };
  const pickStock = (preset: LabelPreset) => { setChoice({ kind: "stock", preset }); setWidth(preset.width); setHeight(preset.height); };
  const typed = (w: number, h: number) => {
    setWidth(w); setHeight(h);
    const paper = paperMatch(w, h);
    setChoice(paper ? { kind: "paper", paper: { ...paper, width: w, height: h } } : { kind: "custom" });
  };
  const swap = () => typed(height, width);
  // With the ratio locked, changing one side moves the other to match.
  const ratio = width / height;
  const typedWidth = (n: number) => typed(n, locked ? Math.round((n / ratio) * 1000) / 1000 : height);
  const typedHeight = (n: number) => typed(locked ? Math.round(n * ratio * 1000) / 1000 : width, n);
  const box = (() => { const k = 84 / Math.max(width, height); return { w: Math.max(6, width * k), h: Math.max(6, height * k) }; })();

  const heading = useMemo(() => {
    if (choice.kind === "stock") return { title: `Avery ${choice.preset.code}`, detail: `${choice.preset.name} · ${sizeText(choice.preset.width, choice.preset.height)}` };
    if (choice.kind === "paper") { const p = paperMatch(width, height); return { title: p ? paperLabel({ ...p, width, height }) : "Custom", detail: "One design fills each page." }; }
    return { title: "Custom", detail: `${sizeText(width, height)}` };
  }, [choice, width, height]);

  const create = () => {
    if (choice.kind === "stock") onCreate({ width: choice.preset.width, height: choice.preset.height }, stockSheet(choice.preset, baseSheet));
    else if (choice.kind === "paper") onCreate({ width, height }, wholePage(width, height, baseSheet));
    else onCreate({ width, height }, customSheet(width, height, baseSheet));
  };

  const q = query.trim().toLowerCase();
  const stocks = averyPresets.filter((p) => !q || `${p.code} ${p.name} ${p.width}x${p.height}`.toLowerCase().includes(q));

  return (
    <div className="dialog-scrim" onPointerDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="dialog new-dialog" role="dialog" aria-modal="true" aria-labelledby="new-title">
        <div className="dialog-head">
          <div><h2 id="new-title">New blank project</h2><p>Start with a blank design. Pick a size, or type your own.</p></div>
          <button className="icon-button" aria-label="Cancel" onClick={onCancel}><X size={17} /></button>
        </div>
        <div className="dialog-body" data-scroll>
          <div className={`size-summary ${choice.kind}`} aria-live="polite"><strong>{heading.title}</strong><small>{heading.detail}</small></div>
          <div className="new-size">
            <div className="new-size-fields">
              <Pair label="Width (in)"><NumberField value={width} min={0.1} step={0.05} places={3} onChange={typedWidth} /></Pair>
              <Pair label="Height (in)"><NumberField value={height} min={0.1} step={0.05} places={3} onChange={typedHeight} /></Pair>
              <div className="new-size-tools">
                <button type="button" className={locked ? "icon-toggle active" : "icon-toggle"} aria-pressed={locked} aria-label="Lock aspect ratio" title="Lock aspect ratio" onClick={() => setLocked((v) => !v)}>{locked ? <Lock size={17} /> : <Unlock size={17} />}</button>
                <button type="button" className="icon-toggle" aria-label="Swap width and height" title="Swap width and height" onClick={swap}><RotateCw size={17} /></button>
              </div>
            </div>
            <div className="new-size-preview" aria-hidden="true"><div style={{ width: box.w, height: box.h }} /><small>{Number((width / height).toFixed(2))} : 1</small></div>
          </div>

          <h3 className="new-group">PAPER AND CARDS</h3>
          <div className="paper-grid">
            {PAPER_SIZES.map((p) => {
              const on = choice.kind === "paper" && paperMatch(width, height)?.id === p.id;
              return <button key={p.id} className={on ? "paper-chip selected" : "paper-chip"} onClick={() => pickPaper(p)}><strong>{p.name}</strong><small>{sizeText(p.width, p.height)}</small>{on && <Check size={12} />}</button>;
            })}
          </div>

          <h3 className="new-group">LABEL AND CARD STOCK <span>AVERY</span></h3>
          <div className="field-search"><Search size={14} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by number, name, or size" aria-label="Search label formats" /></div>
          <div className="stock-list">
            {stocks.map((p) => (
              <button key={p.code} className={choice.kind === "stock" && choice.preset.code === p.code ? "preset-option selected" : "preset-option"} onClick={() => pickStock(p)}>
                <span><strong>Avery {p.code}</strong><small>{p.name}</small></span><em>{p.width} × {p.height}″</em>
              </button>
            ))}
            {!stocks.length && <p className="empty-note">No formats match.</p>}
          </div>
        </div>
        <div className="dialog-foot">
          <span className="spacer" />
          <button className="button" onClick={onCancel}>Cancel</button>
          <button className="button button-primary" onClick={create}>Create project</button>
        </div>
      </div>
    </div>
  );
}
