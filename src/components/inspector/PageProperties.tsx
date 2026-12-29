import { SizePair } from "../SizePair";
import { useState } from "react";
import { AutoLayoutDialog } from "../AutoLayoutDialog";
import { DEFAULT_TILE, tileGrid } from "../../lib/tiles";
import { ChevronDown, LayoutGrid, Plus, AlertTriangle, Copy, Hash, ListFilter, RotateCcw, Trash2, X, PencilLine } from "lucide-react";
import type { Plan, Sheet } from "../../types";
import { FOLDS } from "../../lib/fold";
import { prettyField } from "../../lib/data";
import { NumberField, Pair, Section } from "../Fields";
import { PrinterCalibrationSection } from "../PrinterCalibrationSection";
import { StockPicker } from "../StockPicker";
import { PinPicker } from "../PinPicker";
import { useCardShape } from "../CardShape";
import type { Props, MultiInfo } from "./types";
import { NO_MIXED } from "./types";
import type { TextSel } from "./types";
import { UI } from "../../lib/uiColors";

/** The page designs (letter, badge sheet, the back of a page…) and what prints, and in what order. */
function PagesSection({ pages }: { pages: Props["pages"] }) {
  const { list, activeId, plan } = pages;
  const name = (id: string) => list.find((p) => p.id === id)?.name ?? "Page";
  const setStep = (id: string, change: Partial<Plan["steps"][number]>) => pages.onPlan({ ...plan, steps: plan.steps.map((s) => (s.id === id ? { ...s, ...change } : s)) });
  const move = (i: number, by: number) => { const steps = [...plan.steps]; const j = i + by; if (j < 0 || j >= steps.length) return; [steps[i], steps[j]] = [steps[j], steps[i]]; pages.onPlan({ ...plan, steps }); };
  return (
    <>
      <Section key={list.length > 1 ? "pages-many" : "pages-one"} title="PAGE TEMPLATES" defaultOpen={list.length > 1}>
        <p className="hint first">A page template is a sheet layout: a letter, a badge sheet, the back of a page. All of them are the same paper size, so one print job can use them together. Name them here, then say below what prints and in what order.</p>
        {list.length > 1 && (
          <div className="segmented" role="group" aria-label="Page templates">
            {list.map((p, i) => <button key={p.id} className={p.id === activeId ? "active" : ""} aria-pressed={p.id === activeId} onClick={() => pages.onActivate(p.id)} title={p.name}>{String.fromCharCode(65 + i)}</button>)}
          </div>
        )}
        <div className="variant-list">
          {list.map((p, i) => p.id === activeId && (
            <div key={p.id} className="variant-row active">
              <span className="variant-letter" aria-hidden="true">{String.fromCharCode(65 + i)}</span>
              <input className="variant-name" value={p.name} onChange={(e) => pages.onRename(p.id, e.target.value)} aria-label="Page template name" />
              {list.length > 1 && i > 0 && <button className="mini-button" title="Delete this page template" aria-label={`Delete ${p.name}`} onClick={() => pages.onDelete(p.id)}><Trash2 size={13} /></button>}
            </div>
          ))}
        </div>
        <div className="property-actions page-actions">
          <button className="button" onClick={pages.onAdd}><Plus size={14} /> Add page</button>
          <button className="button" onClick={() => pages.onDuplicate(activeId)}><Copy size={14} /> Duplicate</button>
          <button className="button" title="Adds the same cards mirrored side to side, printed right after this page, for double-sided sheets" onClick={() => pages.onBack(activeId)}><RotateCcw size={14} /> Add back side</button>
        </div>
      </Section>
      <Section key={list.length > 1 ? "plan-many" : "plan-one"} title="WHAT PRINTS" defaultOpen={false} spark={{ id: "plan", title: "Print order", text: "List the pages to print. Turn on Collate by record to print each record's pages together, such as a letter, a thank-you, and a badge for every person." }}>
        <label className="check-row">
          <input type="checkbox" checked={plan.group > 0} onChange={(e) => pages.onPlan({ ...plan, group: e.target.checked ? 1 : 0 })} />
          <span>Collate by record</span>
        </label>
        <div className="plan-steps">
          {plan.steps.map((s, i) => (
            <div key={s.id} className="plan-step">
              <span className="plan-num">{i + 1}</span>
              <select className="select" value={s.pageId} aria-label={`Page ${i + 1}`} onChange={(e) => setStep(s.id, { pageId: e.target.value })}>
                {list.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <span className="plan-move">
                <button className="mini-button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ChevronDown size={12} style={{ transform: "rotate(180deg)" }} /></button>
                <button className="mini-button" aria-label="Move down" disabled={i === plan.steps.length - 1} onClick={() => move(i, 1)}><ChevronDown size={12} /></button>
              </span>
              <button className="mini-button" aria-label="Remove this page" disabled={plan.steps.length < 2} onClick={() => pages.onPlan({ ...plan, steps: plan.steps.filter((x) => x.id !== s.id) })}><X size={13} /></button>
            </div>
          ))}
        </div>
        <button className="button wide" onClick={() => pages.onPlan({ ...plan, steps: [...plan.steps, { id: Math.random().toString(36).slice(2, 8), pageId: activeId }] })}><Plus size={14} /> Add a page</button>
        <p className="hint">
          {plan.group > 0 ? "Collated: every page prints for one record, then the next record." : "Not collated: each page prints for all the records before the next page starts."}
          {" "}Pages in this print: {plan.steps.map((s) => name(s.pageId)).join(" → ")}. <strong>{pages.sheetCount}</strong> {pages.sheetCount === 1 ? "sheet" : "sheets"} in all.
        </p>
      </Section>
    </>
  );
}

export function PageSetup({ onEditCopies, pages, shared, onShared, cards, templateWidth, templateHeight, onPreset, onPin, sheet, onSheet, pageCount, overflow, fields, onAudit, auditCount, editedList, onDiscardAllOverrides, onJumpInstance, onResetInstanceById, printer, onCalibrationSheet }: Props) {
  const [autoOpen, setAutoOpen] = useState(false);
  const [lockPage, setLockPage] = useState(false);
  const cardShape = useCardShape();
  const size = sheet.pageWidth === 8.5 && sheet.pageHeight === 11 ? "letter" : sheet.pageWidth === 11 && sheet.pageHeight === 17 ? "tabloid" : sheet.pageWidth === 11.69 && sheet.pageHeight === 16.54 ? "a3" : sheet.pageWidth === 8.27 && sheet.pageHeight === 11.69 ? "a4" : "custom";
  const card = cards.selected;
  return (
    <>
      {card && (
        <Section title="SELECTED CARD">
          {onEditCopies && <button type="button" className="button wide" onClick={onEditCopies}><PencilLine size={14} /> Override this record</button>}
          <Pair label="Record on this sheet">
            <NumberField value={card.number} min={1} max={99} step={1} places={0} onChange={(n) => cards.onNumber(n)} />
          </Pair>
          <p className="hint">Cards with the same number show the same record. Each higher number is the next record.</p>
          {cards.templates.length > 1 && (
            <Pair label="Template">
              <select className="select" value={card.variantId ?? ""} onChange={(e) => cards.onTemplate(e.target.value || undefined)}>
                <option value="">Automatic (by the alternating rules)</option>
                {cards.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </Pair>
          )}
          <Pair label="Turn">
            <div className="segmented" role="group" aria-label="Turn the card">
              {([0, 90, 180, 270] as const).map((d) => <button key={d} className={(card.rotation ?? 0) === d ? "active" : ""} onClick={() => cards.onRotate(d)}>{d}°</button>)}
            </div>
          </Pair>
          <label className="check-row"><input type="checkbox" checked={!!card.mirror} onChange={(e) => cards.onMirror(e.target.checked)} /><span>Mirror image (for iron-on transfers)</span></label>
          <div className="two-col spaced">
            <Pair label="Left (inches)"><NumberField value={card.x} min={0} step={0.05} places={3} onChange={(n) => cards.onPosition(n, card.y)} /></Pair>
            <Pair label="Top (inches)"><NumberField value={card.y} min={0} step={0.05} places={3} onChange={(n) => cards.onPosition(card.x, n)} /></Pair>
          </div>
          <div className="property-actions">
            <button className="button" onClick={cards.onDuplicate}><Copy size={14} /> Duplicate</button>
            <button className="button danger" disabled={cards.count < 2} onClick={cards.onDelete}><Trash2 size={14} /> Delete</button>
          </div>
        </Section>
      )}
      <p className="plan-summary"><strong>{pages.summary}</strong></p>
      {!sheet.tile && (
        <div className="auto-layout-entry">
          <button className="button primary wide" onClick={() => setAutoOpen(true)}><LayoutGrid size={14} /> Lay out the cards… <small>({sheet.placements ? "arranged by hand" : sheet.flow ? (sheet.fillOrder === "rows" ? "flow across rows" : "flow down columns") : sheet.fillOrder === "columns" ? "column first" : "row first"})</small></button>
          <p className="hint">Fills this page with your cards in order: row first, column first, or flowing by content, with the spacing worked out for you.</p>
          {autoOpen && <AutoLayoutDialog sheet={sheet} handArranged={!!sheet.placements} templateWidth={templateWidth} templateHeight={templateHeight} numbering={cards.mode} onNumbering={cards.onNumberAll} templates={cards.templates} onApply={(patch) => onSheet({ ...patch, placements: undefined })} onFill={cards.onFill} onClose={() => setAutoOpen(false)} />}
        </div>
      )}
      <PagesSection pages={pages} />
      <SeriesSection cards={cards} />
      <Section title="SHEET SIZE">
        <select className="select" value={size} onChange={(e) => {
          if (e.target.value === "letter") onSheet({ pageWidth: 8.5, pageHeight: 11 });
          else if (e.target.value === "a4") onSheet({ pageWidth: 8.27, pageHeight: 11.69 });
          else if (e.target.value === "tabloid") onSheet({ pageWidth: 11, pageHeight: 17 });
          else if (e.target.value === "a3") onSheet({ pageWidth: 11.69, pageHeight: 16.54 });
        }}>
          <option value="letter">US Letter · 8.5 × 11 in</option><option value="tabloid">Tabloid · 11 × 17 in</option><option value="a4">A4 · 8.27 × 11.69 in</option><option value="a3">A3 · 11.69 × 16.54 in</option><option value="custom">Custom</option>
        </select>
        <div className="spaced"><SizePair width={sheet.pageWidth} height={sheet.pageHeight} min={1} unit="in" locked={lockPage} onLock={setLockPage}
          onChange={({ width, height }) => onSheet({ ...(width !== undefined ? { pageWidth: width } : null), ...(height !== undefined ? { pageHeight: height } : null) })} /></div>
        {pages.list.length > 1 && <p className="hint">Every page template uses this paper size.</p>}
      </Section>
      <TileSection sheet={sheet} onSheet={onSheet} templateWidth={templateWidth} templateHeight={templateHeight} />
      {!sheet.tile && <PinPicker template={{ width: templateWidth, shape: cardShape }} onPin={onPin} />}
      {!sheet.tile && <StockPicker templateWidth={templateWidth} templateHeight={templateHeight} sheet={sheet} onPreset={onPreset} />}
      {sheet.tile ? null : cards.custom ? (
        <Section title="ARRANGEMENT">
          <p className="hint first"><strong>Custom layout</strong> · {cards.count} {cards.count === 1 ? "card" : "cards"}. Drag cards on the sheet, or add more from the Templates drawer.</p>
          <div className="property-actions">
            <button className="button" onClick={cards.onAdd}><Plus size={14} /> Add a card</button>
            <button className="button" onClick={cards.onReset}><RotateCcw size={14} /> Back to a grid</button>
          </div>
        </Section>
      ) : (
      <>
      <Section title="CARDS PER SHEET">
        <div className="two-col">
          <Pair label="Columns"><NumberField value={sheet.columns} min={1} max={20} step={1} places={0} onChange={(n) => onSheet({ columns: Math.round(n) })} /></Pair>
          <Pair label="Rows"><NumberField value={sheet.rows} min={1} max={30} step={1} places={0} onChange={(n) => onSheet({ rows: Math.round(n) })} /></Pair>
        </div>
        <p className="hint">A grid fills the page evenly. Drag any card, or add one, to arrange the page by hand instead.</p>
      </Section>
      <Section title="SHEET MARGINS">
        <div className="two-col">
          <Pair label="Left"><NumberField value={sheet.marginX} min={0} unit="in" onChange={(n) => onSheet({ marginX: n })} /></Pair>
          <Pair label="Top"><NumberField value={sheet.marginY} min={0} unit="in" onChange={(n) => onSheet({ marginY: n })} /></Pair>
        </div>
      </Section>
      <Section title="CARD SPACING">
        <div className="two-col">
          <Pair label="Horizontal"><NumberField value={sheet.gapX} min={0} unit="in" onChange={(n) => onSheet({ gapX: n })} /></Pair>
          <Pair label="Vertical"><NumberField value={sheet.gapY} min={0} unit="in" onChange={(n) => onSheet({ gapY: n })} /></Pair>
        </div>
      </Section>
      </>
      )}
      <Section title="RECORD ORDER" defaultOpen={false}>
        <Pair label="Sort the sheets by">
          <select className="select" value={shared.sortField ?? ""} onChange={(e) => onShared({ sortField: e.target.value || undefined })}>
            <option value="">The order in the data table</option>
            {fields.map((f) => <option key={f} value={f}>{prettyField(f)}</option>)}
          </select>
        </Pair>
        {shared.sortField && (
          <div className="segmented spaced-block">
            <button className={(shared.sortDir ?? 1) === 1 ? "active" : ""} onClick={() => onShared({ sortDir: 1 })}>A → Z</button>
            <button className={shared.sortDir === -1 ? "active" : ""} onClick={() => onShared({ sortDir: -1 })}>Z → A</button>
          </div>
        )}
        <p className="hint">Only changes the printed and previewed order. Numbers sort as numbers.</p>
      </Section>
      <Section title="TEXT FIT" defaultOpen={false}>
        <button className="button wide first" onClick={() => onAudit(null)}><AlertTriangle size={14} /> Check text fit across all records</button>
        <p className="hint">{auditCount ? `${auditCount} text${auditCount === 1 ? "" : "s"} on this sheet ${auditCount === 1 ? "doesn’t" : "don’t"} fit — look for the orange badges.` : "Nothing on this sheet is too long for its box."}</p>
      </Section>
      <Section title="OVERRIDDEN RECORDS" defaultOpen={editedList.length > 0} unit={editedList.length ? String(editedList.length) : undefined}>
        {editedList.length === 0 ? <p className="hint first">Nothing is overridden. Select a card and choose <strong>Override this record</strong>, then click or double-click anything on a sheet to change just that record: a name, a photo, a color.</p> : (
          <div className="edited-list">
            {editedList.slice(0, 40).map((e) => (
              <div key={e.recordId} className="edited-row">
                <button className="edited-jump" onClick={() => onJumpInstance(e.recordId)} title="Show on the sheet">{e.label}</button>
                <button className="mini-button" aria-label={`Discard override for ${e.label}`} title="Discard override" onClick={() => onResetInstanceById(e.recordId)}><X size={13} /></button>
              </div>
            ))}
            <button type="button" className="button wide danger" onClick={onDiscardAllOverrides}>Discard all overrides ({editedList.length})</button>
          </div>
        )}
      </Section>
      <PrinterCalibrationSection printer={printer} onTestSheet={onCalibrationSheet} />
      <Section title="FOLD">
        <select className="select" aria-label="Fold" value={sheet.fold ?? ""} onChange={(e) => onSheet({ fold: (e.target.value || undefined) as Sheet["fold"] })}>
          {FOLDS.map((f) => <option key={f.id} value={f.id}>{f.label} · {f.detail}</option>)}
        </select>
        <p className="hint">Adds a dashed fold line to the page (not printed) and shows the folded piece in Preview's Mockup view. Turn a panel upside down with Turn so it reads upright once folded.</p>
      </Section>
      <Section title="PRINT OPTIONS">
        <label className="check-row"><input type="checkbox" checked={sheet.cropMarks} onChange={(e) => onSheet({ cropMarks: e.target.checked })} /> Crop marks in the page margins</label>
        <p className="hint">Shown in print preview and on printed sheets. They need roughly ¼″ of margin to appear.</p>
      </Section>
      {!sheet.tile && <Section title="RECORD NUMBERING">
        <div className="mode-options">
          <button className={cards.mode === "same" ? "mode-option active" : "mode-option"} onClick={() => cards.onNumberAll("same")}><Copy size={15} /><span><strong>One record per sheet</strong><small>Number every card 1: the whole sheet shows one record</small></span></button>
          <button className={cards.mode === "each" ? "mode-option active" : "mode-option"} onClick={() => cards.onNumberAll("each")}><ListFilter size={15} /><span><strong>Each card a new record</strong><small>Number the cards 1, 2, 3… in reading order</small></span></button>
          <div className={cards.mode === "custom" ? "mode-option active static" : "mode-option static dim"} aria-current={cards.mode === "custom"}><Hash size={15} /><span><strong>Custom</strong><small>{cards.mode === "custom" ? `${cards.perSheet} ${cards.perSheet === 1 ? "record" : "records"} per sheet. Pick a card to change its number.` : "Appears when you change a card's number by hand"}</small></span></div>
        </div>
      </Section>}
      {overflow && !sheet.tile && <p className="warning"><AlertTriangle size={14} /> Some cards don’t fit on the page. Move them, or reduce the margins, spacing, or the number of rows and columns.</p>}
      <div className="output-summary"><div><span>{sheet.tile ? "Pages per design" : "Cards per sheet"}</span><strong>{sheet.tile ? tileGrid(sheet, templateWidth, templateHeight).count : cards.count}</strong></div><div><span>Sheets to print</span><strong>{pageCount}</strong></div></div>
    </>
  );
}

/** Fill the sheet with a repeating series of templates (A A B A A B…), and print copies of it without needing any data. */
function SeriesSection({ cards }: { cards: Props["cards"] }) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [same, setSame] = useState(true);
  const many = cards.templates.length > 1;
  const series = cards.templates.map((t) => ({ variantId: t.id, count: counts[t.id] ?? 1 }));
  return (
    <>
      {many && (
        <Section title="REPEAT TEMPLATES ON THE SHEET" defaultOpen={false} spark={{ id: "series", title: "Repeat a set of designs", text: "Fill a whole sheet with your templates in a repeating pattern, such as four of each button, without needing a data file." }}>
          <p className="hint first">Say how many of each template, then fill the sheet. The set repeats until every card on the sheet has a template: two of A and one of B gives A, A, B, A, A, B…</p>
          {cards.templates.map((t, i) => (
            <Pair key={t.id} label={`${String.fromCharCode(65 + i)} · ${t.name}`}>
              <NumberField value={counts[t.id] ?? 1} min={0} max={99} step={1} places={0} onChange={(n) => setCounts({ ...counts, [t.id]: Math.max(0, Math.round(n)) })} />
            </Pair>
          ))}
          <label className="check-row"><input type="checkbox" checked={same} onChange={(e) => setSame(e.target.checked)} /><span>Every sheet is the same (no data needed)</span></label>
          <button className="button wide" disabled={series.every((x) => x.count === 0)} onClick={() => cards.onFill(series, same)}><LayoutGrid size={14} /> Fill the sheet</button>
        </Section>
      )}
      <Section title="COPIES WITHOUT DATA" defaultOpen={false}>
        <label className="check-row"><input type="checkbox" checked={!!cards.copies} onChange={(e) => cards.onCopies(e.target.checked ? 1 : undefined)} /><span>Print copies of this sheet, ignoring the data table</span></label>
        {cards.copies ? <Pair label="Copies"><NumberField value={cards.copies} min={1} max={999} step={1} places={0} onChange={(n) => cards.onCopies(Math.max(1, Math.round(n)))} /></Pair> : null}
        <p className="hint">For designs that are pictures only. Turn it off to print your records again.</p>
      </Section>
    </>
  );
}

/** Print one large design (a game board, a mural, a banner) across several pages that line up, with a little overlap. */
function TileSection({ sheet, onSheet, templateWidth, templateHeight }: { sheet: Sheet; onSheet: (patch: Partial<Sheet>) => void; templateWidth: number; templateHeight: number }) {
  const on = !!sheet.tile;
  const g = tileGrid(sheet, templateWidth, templateHeight);
  const fmt = (n: number) => String(Number(n.toFixed(2)));
  // A map of the whole design with each page's window outlined, numbered in print order.
  const tiles = Array.from({ length: g.count }, (_, i) => ({ i, col: i % g.cols, row: Math.floor(i / g.cols) }));
  const mapW = 260, scale = mapW / templateWidth, mapH = Math.min(260, templateHeight * scale), k = Math.min(scale, mapH / templateHeight);
  return (
    <Section title="TILE A LARGE DESIGN" defaultOpen={on}>
      <label className="check-row">
        <input type="checkbox" checked={on} onChange={(e) => onSheet(e.target.checked ? { tile: DEFAULT_TILE, cropMarks: false, ...(sheet.marginX < 0.25 || sheet.marginY < 0.25 ? { marginX: Math.max(0.25, sheet.marginX), marginY: Math.max(0.25, sheet.marginY) } : {}) } : { tile: undefined })} />
        <span>Print the template across several pages</span>
      </label>
      {!on && <p className="hint">For a design bigger than the paper: a game board, a banner, a mural. Make the template its full size, then it is cut into pages you trim and tape together.</p>}
      {on && sheet.tile && (
        <>
          <div className="two-col">
            <Pair label="Overlap"><NumberField value={sheet.tile.overlap} min={0} max={2} step={0.05} unit="in" onChange={(n) => onSheet({ tile: { ...sheet.tile!, overlap: Math.max(0, n) } })} /></Pair>
            <Pair label="Page margin"><NumberField value={sheet.marginX} min={0} max={2} step={0.05} unit="in" onChange={(n) => onSheet({ marginX: n, marginY: n })} /></Pair>
          </div>
          <label className="check-row"><input type="checkbox" checked={sheet.tile.marks !== false} onChange={(e) => onSheet({ tile: { ...sheet.tile!, marks: e.target.checked } })} /><span>Corner ticks, overlap guides and a tile label</span></label>
          <p className="hint"><strong>{fmt(templateWidth)} × {fmt(templateHeight)} in</strong> prints on <strong>{g.cols} × {g.rows} = {g.count}</strong> {g.count === 1 ? "page" : "pages"}. Margin is the unprintable border of your printer; overlap is the strip repeated on neighboring pages so you can trim and line them up. Dashed guides show where the next page begins.</p>
          <svg className="tile-map" viewBox={`0 0 ${templateWidth * k} ${templateHeight * k}`} width="100%" style={{ maxWidth: mapW, display: "block" }} role="img" aria-label={`The design cut into ${g.cols} by ${g.rows} pages`}>
            <rect width={templateWidth * k} height={templateHeight * k} fill={UI.surface} stroke={UI.ink4} />
            {tiles.map((t) => {
              const x = t.col * g.stepX, y = t.row * g.stepY, w = Math.min(g.areaW, templateWidth - x), h = Math.min(g.areaH, templateHeight - y);
              return (
                <g key={t.i}>
                  <rect x={x * k} y={y * k} width={w * k} height={h * k} fill={UI.accentTintLight} stroke={UI.accent} strokeWidth={1} />
                  <text x={(x + w / 2) * k} y={(y + h / 2) * k} textAnchor="middle" dominantBaseline="middle" fontSize={Math.max(8, Math.min(w, h) * k * 0.3)} fill={UI.accentInk}>{t.i + 1}</text>
                </g>
              );
            })}
          </svg>
        </>
      )}
    </Section>
  );
}
