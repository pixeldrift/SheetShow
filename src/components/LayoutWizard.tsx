import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, LayoutList, X } from "lucide-react";
import type { DesignItem, RecordMeta, RecordRow, Template } from "../types";
import { prettyField, PX_PER_IN } from "../lib/data";
import { applyConditions } from "../lib/conditions";
import { fitTemplate } from "../lib/flow";
import { buildFlowLayout, type WizardOptions } from "../lib/wizard";
import { itemFrame, TemplateThumbnail } from "./ItemShape";

type Props = {
  /** The data's fields, in table order. */
  fields: string[];
  records: RecordRow[];
  templateWidth: number;
  /** The template already has objects of your own: offer to keep them. */
  hasDesign: boolean;
  onApply: (items: DesignItem[], height: number, grows: boolean, replace: boolean) => void;
  onCancel: () => void;
};

/** A few questions that lay the chosen fields out as rows (with blank ones closing up), so a design does not have to be arranged by hand. */
export function LayoutWizard({ fields, records, templateWidth, hasDesign, onApply, onCancel }: Props) {
  const [chosen, setChosen] = useState<string[]>(() => fields.slice(0, Math.min(4, fields.length)));
  const [heading, setHeading] = useState(true);
  const [labels, setLabels] = useState<WizardOptions["labels"]>("above");
  const [stack, setStack] = useState(true);
  const [divider, setDivider] = useState(true);
  const [skipLast, setSkipLast] = useState(true);
  const [replace, setReplace] = useState(!hasDesign);
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [onCancel]);

  const built = useMemo(() => buildFlowLayout({ fields: chosen, heading, labels, stack, divider, dividerSkipsLast: skipLast, width: templateWidth }), [chosen, heading, labels, stack, divider, skipLast, templateWidth]);
  const move = (field: string, by: -1 | 1) => setChosen((list) => { const i = list.indexOf(field), j = i + by; if (i < 0 || j < 0 || j >= list.length) return list; const next = [...list]; [next[i], next[j]] = [next[j], next[i]]; return next; });
  const toggle = (field: string) => setChosen((list) => (list.includes(field) ? list.filter((f) => f !== field) : [...list, field]));

  // The preview shows the first few records, each at its own height, so blank rows are seen closing up.
  const sample = records.slice(0, 3);
  const template: Pick<Template, "width" | "height" | "grow"> = { width: templateWidth, height: built.height, grow: stack ? { axis: "height", anchor: "start", min: 0.4 } : undefined };
  const cards = sample.map((record, i) => {
    const meta: RecordMeta = { recordNumber: i + 1, pageNumber: 1, recordCount: records.length, pageCount: 1 };
    const fit = fitTemplate(applyConditions(built.items, record, meta, false), template, { record, meta, extent: (item) => ({ w: item.w, h: itemFrame(item, record, meta).h / PX_PER_IN }) }, built.items);
    return { record, meta, fit };
  });

  return (
    <div className="dialog-scrim" onPointerDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="dialog wizard-dialog" role="dialog" aria-modal="true" aria-labelledby="wizard-title">
        <div className="dialog-head">
          <div><h2 id="wizard-title">Lay out your fields</h2><p>Pick the fields and how they read. The rows follow each other, and a row with nothing in it takes no room.</p></div>
          <button className="icon-button" aria-label="Cancel" onClick={onCancel}><X size={17} /></button>
        </div>
        <div className="dialog-body wizard-body" data-scroll>
          <div className="wizard-options">
            <h3>Fields, in order</h3>
            <div className="wizard-fields">
              {chosen.map((f, i) => (
                <div className="wizard-field on" key={f}>
                  <label><input type="checkbox" checked onChange={() => toggle(f)} /> {prettyField(f)}</label>
                  <button className="mini-button" aria-label={`Move ${prettyField(f)} up`} disabled={i === 0} onClick={() => move(f, -1)}><ArrowUp size={13} /></button>
                  <button className="mini-button" aria-label={`Move ${prettyField(f)} down`} disabled={i === chosen.length - 1} onClick={() => move(f, 1)}><ArrowDown size={13} /></button>
                </div>
              ))}
              {fields.filter((f) => !chosen.includes(f)).map((f) => (
                <div className="wizard-field" key={f}><label><input type="checkbox" checked={false} onChange={() => toggle(f)} /> {prettyField(f)}</label></div>
              ))}
            </div>
            <label className="check-row"><input type="checkbox" checked={heading} onChange={(e) => setHeading(e.target.checked)} /><span>Make the first field a heading</span></label>
            <label className="pair"><span>Field names</span>
              <select className="select" value={labels} onChange={(e) => setLabels(e.target.value as WizardOptions["labels"])} aria-label="Where the field names go">
                <option value="above">Above each value</option><option value="beside">Beside each value</option><option value="none">Not shown</option>
              </select>
            </label>
            <label className="check-row"><input type="checkbox" checked={stack} onChange={(e) => setStack(e.target.checked)} /><span>Close up blank rows and fit the card to its content</span></label>
            <label className="check-row"><input type="checkbox" checked={divider} onChange={(e) => setDivider(e.target.checked)} /><span>A line after each record</span></label>
            {divider && <label className="check-row nested"><input type="checkbox" checked={skipLast} onChange={(e) => setSkipLast(e.target.checked)} /><span>Not after the last record</span></label>}
            {hasDesign && (
              <div className="segmented" role="group" aria-label="What to do with the current design">
                <button className={replace ? "active" : ""} aria-pressed={replace} onClick={() => setReplace(true)}>Replace the design</button>
                <button className={!replace ? "active" : ""} aria-pressed={!replace} onClick={() => setReplace(false)}>Add below it</button>
              </div>
            )}
          </div>
          <div className="wizard-preview" aria-label="Preview of the first records">
            {cards.map(({ record, meta, fit }, i) => (
              <div key={i} className="wizard-card" style={{ width: fit.width * PX_PER_IN * 0.8, height: fit.height * PX_PER_IN * 0.8 }}>
                <div style={{ transform: "scale(0.8)", transformOrigin: "top left" }}>
                  <TemplateThumbnail items={fit.items} record={record} meta={meta} width={fit.width} height={fit.height} quiet />
                </div>
              </div>
            ))}
            {!cards.length && <p className="hint">Add some records to see a preview.</p>}
          </div>
        </div>
        <div className="dialog-foot">
          <span className="spacer" />
          <button className="button" onClick={onCancel}>Cancel</button>
          <button className="button primary" disabled={!chosen.length} onClick={() => onApply(built.items, built.height, stack, replace)}><LayoutList size={14} /> Lay out {chosen.length} field{chosen.length === 1 ? "" : "s"}</button>
        </div>
      </div>
    </div>
  );
}
