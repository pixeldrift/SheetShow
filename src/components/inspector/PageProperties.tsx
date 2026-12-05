import { ChevronDown, Plus, AlertTriangle, Copy, Hash, ListFilter, RotateCcw, Trash2, X, PencilLine } from "lucide-react";
import type { Plan } from "../../types";
import { prettyField } from "../../lib/data";
import { NumberField, Pair, Section } from "../Fields";
import { PrinterCalibrationSection } from "../PrinterCalibrationSection";
import { StockPicker } from "../StockPicker";
import type { Props, MultiInfo } from "./types";
import { NO_MIXED } from "./types";
import type { TextSel } from "./types";

/** The page designs (letter, badge sheet, the back of a page…) and what prints for each packet of records. */
function PagesSection({ pages }: { pages: Props["pages"] }) {
  const { list, activeId, plan } = pages;
  const name = (id: string) => list.find((p) => p.id === id)?.name ?? "Page";
  const setStep = (id: string, change: Partial<Plan["steps"][number]>) => pages.onPlan({ ...plan, steps: plan.steps.map((s) => (s.id === id ? { ...s, ...change } : s)) });
  const move = (i: number, by: number) => { const steps = [...plan.steps]; const j = i + by; if (j < 0 || j >= steps.length) return; [steps[i], steps[j]] = [steps[j], steps[i]]; pages.onPlan({ ...plan, steps }); };
  const ruleValue = (s: Plan["steps"][number]) => (!s.when ? "all" : s.when.every === 2 && s.when.start === 1 ? "odd" : s.when.every === 2 && s.when.start === 2 ? "even" : "nth");
  const groupMode = plan.group === 0 ? "all" : plan.group === 1 ? "one" : "set";
  return (
    <>
      <Section key={list.length > 1 ? "many" : "one"} title="PAGE TEMPLATES" defaultOpen={list.length > 1}>
        <p className="hint first">A page template is a sheet layout: a letter, a badge sheet, the back of a page. All of them are the same paper size, so one print job can use them together. Name them here, then say below what prints and in what order.</p>
        <div className="variant-list">
          {list.map((p, i) => (
            <div key={p.id} className={p.id === activeId ? "variant-row active" : "variant-row"}>
              <button className="variant-letter" onClick={() => pages.onActivate(p.id)} aria-label={`Show ${p.name}`} title="Show this page template">{String.fromCharCode(65 + i)}</button>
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
      <Section key={list.length > 1 ? "many" : "one"} title="WHAT PRINTS" defaultOpen={list.length > 1} spark={{ id: "plan", title: "Packets and plans", text: "Print a letter, a thank-you, and a badge for every person, or all the badges first. Set the steps here." }}>
        <Pair label="Records per packet">
          <select className="select" value={groupMode} onChange={(e) => pages.onPlan({ ...plan, group: e.target.value === "all" ? 0 : e.target.value === "one" ? 1 : Math.max(2, plan.group || 2) })}>
            <option value="all">All records together</option>
            <option value="one">One record (a packet for each person)</option>
            <option value="set">A set of records…</option>
          </select>
        </Pair>
        {groupMode === "set" && <Pair label="Records in each packet"><NumberField value={plan.group} min={2} max={999} step={1} places={0} onChange={(n) => pages.onPlan({ ...plan, group: Math.max(2, Math.round(n)) })} /></Pair>}
        <div className="plan-steps">
          {plan.steps.map((s, i) => (
            <div key={s.id} className="plan-step">
              <span className="plan-num">{i + 1}</span>
              <select className="select" value={s.pageId} aria-label={`Step ${i + 1} page`} onChange={(e) => setStep(s.id, { pageId: e.target.value })}>
                {list.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <select className="select" value={ruleValue(s)} aria-label={`Step ${i + 1} applies to`} onChange={(e) => setStep(s.id, { when: e.target.value === "all" ? undefined : e.target.value === "odd" ? { every: 2, start: 1 } : e.target.value === "even" ? { every: 2, start: 2 } : { every: 3, start: 1 } })}>
                <option value="all">Every packet</option>
                <option value="odd">Odd packets</option>
                <option value="even">Even packets</option>
                {ruleValue(s) === "nth" && <option value="nth">Every {s.when?.every}th…</option>}
              </select>
              <span className="plan-move">
                <button className="mini-button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ChevronDown size={12} style={{ transform: "rotate(180deg)" }} /></button>
                <button className="mini-button" aria-label="Move down" disabled={i === plan.steps.length - 1} onClick={() => move(i, 1)}><ChevronDown size={12} /></button>
              </span>
              <button className="mini-button" aria-label="Remove this step" disabled={plan.steps.length < 2} onClick={() => pages.onPlan({ ...plan, steps: plan.steps.filter((x) => x.id !== s.id) })}><X size={13} /></button>
            </div>
          ))}
        </div>
        <button className="button wide" onClick={() => pages.onPlan({ ...plan, steps: [...plan.steps, { id: Math.random().toString(36).slice(2, 8), pageId: activeId }] })}><Plus size={14} /> Add a step</button>
        <p className="hint">
          {groupMode === "all" ? "Each step prints all the records before the next step starts." : "Each packet prints every step, in order, for its records, then the next packet."}
          {" "}Steps in this plan: {plan.steps.map((s) => name(s.pageId)).join(" → ")}. <strong>{pages.sheetCount}</strong> {pages.sheetCount === 1 ? "sheet" : "sheets"} in all.
        </p>
      </Section>
    </>
  );
}

export function PageSetup({ onEditCopies, pages, shared, onShared, cards, templateWidth, templateHeight, onPreset, sheet, onSheet, pageCount, overflow, fields, onAudit, auditCount, editedList, onDiscardAllOverrides, onJumpInstance, onResetInstanceById, printer, onCalibrationSheet }: Props) {
  const size = sheet.pageWidth === 8.5 && sheet.pageHeight === 11 ? "letter" : sheet.pageWidth === 8.27 && sheet.pageHeight === 11.69 ? "a4" : "custom";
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
      <PagesSection pages={pages} />
      <Section title="SHEET SIZE">
        <select className="select" value={size} onChange={(e) => {
          if (e.target.value === "letter") onSheet({ pageWidth: 8.5, pageHeight: 11 });
          else if (e.target.value === "a4") onSheet({ pageWidth: 8.27, pageHeight: 11.69 });
        }}>
          <option value="letter">US Letter · 8.5 × 11 in</option><option value="a4">A4 · 8.27 × 11.69 in</option><option value="custom">Custom</option>
        </select>
        <div className="two-col spaced">
          <Pair label="Width"><NumberField value={sheet.pageWidth} min={1} step={0.05} unit="in" onChange={(n) => onSheet({ pageWidth: n })} /></Pair>
          <Pair label="Height"><NumberField value={sheet.pageHeight} min={1} step={0.05} unit="in" onChange={(n) => onSheet({ pageHeight: n })} /></Pair>
        </div>
        {pages.list.length > 1 && <p className="hint">Every page template uses this paper size.</p>}
      </Section>
      <StockPicker templateWidth={templateWidth} templateHeight={templateHeight} sheet={sheet} onPreset={onPreset} />
      {cards.custom ? (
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
                <button className="edited-jump" onClick={() => onJumpInstance(e.recordId)} title="Show on the sheet">{e.label}{e.off && <em> · original in use</em>}</button>
                <button className="mini-button" aria-label={`Discard override for ${e.label}`} title="Discard override" onClick={() => onResetInstanceById(e.recordId)}><X size={13} /></button>
              </div>
            ))}
            <button type="button" className="button wide danger" onClick={onDiscardAllOverrides}>Discard all overrides ({editedList.length})</button>
          </div>
        )}
      </Section>
      <PrinterCalibrationSection printer={printer} onTestSheet={onCalibrationSheet} />
      <Section title="PRINT OPTIONS">
        <label className="check-row"><input type="checkbox" checked={sheet.cropMarks} onChange={(e) => onSheet({ cropMarks: e.target.checked })} /> Crop marks in the page margins</label>
        <p className="hint">Shown in print preview and on printed sheets. They need roughly ¼″ of margin to appear.</p>
      </Section>
      <Section title="RECORD NUMBERING">
        <div className="mode-options">
          <button className={cards.mode === "same" ? "mode-option active" : "mode-option"} onClick={() => cards.onNumberAll("same")}><Copy size={15} /><span><strong>One record per sheet</strong><small>Number every card 1: the whole sheet shows one record</small></span></button>
          <button className={cards.mode === "each" ? "mode-option active" : "mode-option"} onClick={() => cards.onNumberAll("each")}><ListFilter size={15} /><span><strong>Each card a new record</strong><small>Number the cards 1, 2, 3… in reading order</small></span></button>
          <div className={cards.mode === "custom" ? "mode-option active static" : "mode-option static dim"} aria-current={cards.mode === "custom"}><Hash size={15} /><span><strong>Custom</strong><small>{cards.mode === "custom" ? `${cards.perSheet} ${cards.perSheet === 1 ? "record" : "records"} per sheet. Pick a card to change its number.` : "Appears when you change a card's number by hand"}</small></span></div>
        </div>
      </Section>
      {overflow && <p className="warning"><AlertTriangle size={14} /> Some cards don’t fit on the page. Move them, or reduce the margins, spacing, or the number of rows and columns.</p>}
      <div className="output-summary"><div><span>Cards per sheet</span><strong>{cards.count}</strong></div><div><span>Sheets to print</span><strong>{pageCount}</strong></div></div>
    </>
  );
}
