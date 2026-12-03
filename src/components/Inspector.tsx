import { useRef, useState } from "react";
import { kindIcon } from "./LayersPanel";
import type { DrawerChrome } from "./DrawerChrome";
import {
  ChevronDown, CircleHelp, FileText, LayoutTemplate, Plus, Shapes, Group, Ungroup,
  AlignCenter, AlignLeft, AlignRight, AlertTriangle, BadgeCheck, ChevronRight, Copy, Eye, EyeOff, FileImage,
  CaseUpper, Hash, Image as ImageIcon, Italic, Underline, Layers, TextCursorInput, Link2Off, ListFilter, Lock, RotateCcw, RotateCw, Search, SlidersHorizontal, Square, Trash2, Type, Unlock,
  X, Filter,
  PencilLine,
} from "lucide-react";
import type { Bleed, CharStyle, DesignItem, LabelPreset, PageMeta, Placement, Plan, Sheet, TextRun } from "../types";
import { selectionStyle } from "../lib/runs";
import { inchLabel } from "../lib/bleed";
import { averyPresets, fieldDisplayName, prettyField, specialFields } from "../lib/data";
import type { FontLibrary } from "../hooks/useFontLibrary";
import { MixedContext, MixedDot, NumberField, Pair, Section } from "./Fields";
import { FontPicker } from "./FontPicker";
import { CropSection, EffectsSection, ImageColorSection, LineSection, PictureSection, ShapeStyleSection, type ImageTools } from "./ItemStyleSections";
import { VariantsSection } from "./VariantSections";
import { ConditionsSection } from "./ConditionsSection";
import { PrinterCalibrationSection } from "./PrinterCalibrationSection";
import { linePoints, lineFromPoints } from "../lib/line";
import { defaultImageSource } from "../lib/images";
import { mergeIssues } from "../lib/merge";
import { TokenEditor } from "./TokenEditor";
import { TokenModeToggle } from "./TokenModeToggle";
import { useTokenMode } from "../lib/tokenMode";
import { StockPicker } from "./StockPicker";
import type { PrinterCalibration } from "../hooks/usePrinterCalibration";

type Props = {
  workspace: "template" | "layout";
  items: DesignItem[];
  selectedItems: DesignItem[];
  onSelect: (ids: string[], additive?: boolean) => void;
  fontLibrary: FontLibrary;
  onRotateBy: (degrees: number) => void;
  imageTools: ImageTools;
  /** Grouping: the selection is exactly one group / could be grouped, plus the actions. */
  groups: {
    wholeGroup: boolean; canGroup: boolean; onGroup: () => void; onUngroup: () => void;
    onRename: (groupId: string, name: string) => void; onUpdateMany: (ids: string[], patch: Partial<DesignItem>, coalesce?: string) => void; onSelectGroupOf: (id: string) => void;
  };
  /** Alternating templates editor. */
  variants: React.ComponentProps<typeof VariantsSection>;
  fields: string[];
  /** Set while editing one record's copy of the template in page layout. */
  /** Edit just the previewed record's copy of the selected object (or stop doing so). Null when it does not apply to the selection. */
  override?: { active: boolean; onToggle: () => void; recordLabel: string } | null;
  /** Page layout: start editing a record's copy by clicking on a sheet. */
  onEditCopies?: () => void;
  instance?: { recordLabel: string; itemEdited: boolean; off: boolean; onRevertItem: () => void; onToggleOff: () => void; onResetInstance: () => void } | null;
  editedList: { recordId: string; label: string; off: boolean }[];
  onJumpInstance: (recordId: string) => void;
  onResetInstanceById: (recordId: string) => void;
  onAudit: (itemId?: string | null) => void;
  printer: PrinterCalibration;
  onCalibrationSheet: () => void;
  /** Text-fit problems on the sheet being shown. */
  auditCount: number;
  /** For the selected text: whether it fits, across the records being printed. */
  fitNote?: { text: string; bad: boolean } | null;
  onUpdate: (id: string, patch: Partial<DesignItem>, coalesce?: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  /** Drag-and-drop in the layer list: put `id` above/below `targetId`. */
  onReorder: (id: string, targetId: string, above: boolean, asGroup: boolean) => void;
  templateWidth: number;
  /** Styling part of a text: the highlighted range, and how to restyle just that range (or the whole text when none). */
  text: { sel: TextSel | null; onSelect: (sel: TextSel | null) => void; onChar: (id: string, change: CharStyle) => void; onText: (id: string, text: string, runs?: TextRun[]) => void };
  /** Page layout: the page designs and the print plan, and the settings every page shares (record order). */
  pages: {
    list: PageMeta[]; activeId: string; plan: Plan; summary: string; sheetCount: number; perSheet: Record<string, number>;
    onActivate: (id: string) => void; onRename: (id: string, name: string) => void; onDuplicate: (id: string) => void; onBack: (id: string) => void; onDelete: (id: string) => void; onAdd: () => void; onPlan: (plan: Plan) => void;
  };
  shared: Sheet; onShared: (patch: Partial<Sheet>) => void;
  /** Page layout: the cards on the sheet and the record numbering. */
  cards: {
    custom: boolean; mode: "same" | "each" | "custom"; count: number; perSheet: number; selected: Placement | null; templates: { id: string; name: string }[];
    onNumberAll: (mode: "same" | "each") => void; onReset: () => void; onNumber: (n: number) => void; onTemplate: (id: string | undefined) => void;
    onPosition: (x: number, y: number) => void; onRotate: (turn: 0 | 90 | 180 | 270) => void; onDuplicate: () => void; onDelete: () => void; onAdd: () => void;
  };
  /** The picture being cropped on the canvas, and the switch for it. */
  crop?: { id: string | null; onToggle: (id: string) => void };
  bleed?: Bleed; bleedInfo: { max: number; effective: number; standard: boolean; custom: boolean; edgeLimited: boolean }; onBleed: (bleed: Bleed | undefined) => void;
  templateMargins?: { top: number; right: number; bottom: number; left: number }; onTemplateMargins: (margins: { top: number; right: number; bottom: number; left: number }) => void;
  templateHeight: number;
  onTemplateSize: (width: number, height: number) => void;
  onPreset: (preset: LabelPreset) => void;
  sheet: Sheet;
  onSheet: (patch: Partial<Sheet>) => void;
  pageCount: number;
  overflow: boolean;
  onClose: () => void;
  chrome: DrawerChrome;
};

export function Inspector(props: Props) {
  const { workspace, items, selectedItems, onSelect, onUpdate, onClose } = props;
  const selected = selectedItems.length === 1 ? selectedItems[0] : null;
  // The header names what the drawer is showing: the selected object, the template, or the page.
  const head = selectedItems.length > 1
    ? { icon: props.groups.wholeGroup ? <Group size={16} /> : <Layers size={16} />, title: props.groups.wholeGroup ? `Group · ${selectedItems[0].groupName ?? ""}` : `${selectedItems.length} objects`, sub: props.groups.wholeGroup ? "Moves and resizes as one" : "Selected together" }
    : selected
      ? { icon: kindIcon(selected, 16), title: selected.name?.trim() || (selected.type === "text" ? "Text" : selected.type === "image" ? "Picture" : selected.type === "line" ? "Line" : "Shape"), sub: selected.field ? `Linked to ${fieldDisplayName(selected.field)}` : selected.type === "image" ? (selected.imageSource ? "Different for each record" : "One picture") : selected.type === "text" ? "Typed text" : selected.type === "line" ? "Two ends, color and style" : "Fill, border and corners" }
      : workspace === "template"
        ? { icon: <LayoutTemplate size={16} />, title: "Template", sub: "Size and label stock" }
        : { icon: <FileText size={16} />, title: "Page", sub: "Sheet, margins and printing" };

  return (
    <aside className="panel right-panel" aria-label="Properties">
      <button type="button" className="panel-heading clickable two-line" title="Close this drawer (or flick it toward the edge)" aria-label={`Close ${head.title} properties`} onPointerDown={props.chrome.header} onClick={(e) => { if (props.chrome.consumeSwipe()) { e.preventDefault(); return; } onClose(); }}>
        <span className="head-icon">{head.icon}</span>
        <span className="head-text"><strong>{head.title}</strong><small>{head.sub}</small></span>
        <ChevronRight size={17} className="heading-chevron" />
      </button>
      <div className="panel-body" data-scroll>
        {selectedItems.length > 1 ? (
          <>
          <MultiEdit items={selectedItems} props={props} />
          <MultiProperties group={props.groups.wholeGroup ? { id: selectedItems[0].groupId!, name: selectedItems[0].groupName ?? "" } : null} groups={props.groups} count={selectedItems.length} onRotateBy={props.onRotateBy} onDuplicate={props.onDuplicate} onDelete={props.onDelete} />
          </>
        ) : selected ? (
          <>
            {selected.groupId && !props.instance && (
              <div className="banner group-note">
                <span>Part of <strong>{selected.groupName ?? "a group"}</strong>.</span>
                <div className="banner-actions">
                  <button className="button" onClick={() => props.groups.onSelectGroupOf(selected.id)}>Select the whole group</button>
                  <button className="button" onClick={props.groups.onUngroup}>Ungroup</button>
                </div>
              </div>
            )}
            {props.override && (
              <div className="override-row">
                <button type="button" className={`button wide${props.override.active ? " primary" : ""}`} onClick={props.override.onToggle}><PencilLine size={14} /> {props.override.active ? "Back to the template" : "Edit this record only"}</button>
                {!props.override.active && <p className="hint">Changes made after this are kept for <strong>{props.override.recordLabel}</strong> only.</p>}
              </div>
            )}
            {props.instance && (
              <div className="banner">
                <span><strong>Overriding {props.instance.recordLabel}.</strong> Changes here affect only this record; everyone else keeps the template.</span>
                <div className="banner-actions">
                  <button className="button" disabled={!props.instance.itemEdited} onClick={props.instance.onRevertItem}>Revert this item</button>
                  <button className="button" onClick={props.instance.onToggleOff}>{props.instance.off ? "Use my overrides again" : "Show template version"}</button>
                  <button className="button" onClick={props.instance.onResetInstance}>Discard all overrides</button>
                </div>
              </div>
            )}
          <ItemProperties text={props.text} cropState={props.crop} item={selected} onUpdate={onUpdate} onDuplicate={props.onDuplicate} onDelete={props.onDelete} fontLibrary={props.fontLibrary} imageTools={props.imageTools} fitNote={props.fitNote} instanceMode={!!props.instance} onFitReview={() => props.onAudit(selected!.id)} />
          </>
        ) : workspace === "template" ? (
          <TemplateSetup {...props} />
        ) : (
          <PageSetup {...props} />
        )}
      </div>
    </aside>
  );
}

const NO_MIXED: ReadonlySet<string> = new Set();
export type TextSel = { id: string; from: number; to: number };
type MultiInfo = { ids: string[]; allText: boolean; allImage: boolean; mixed: ReadonlySet<string> };

/** Merges several objects into one to show in the properties: values they share stay, values that differ are blanked and listed as mixed. */
function mergeItems(items: DesignItem[]): { item: DesignItem; mixed: Set<string> } {
  const mixed = new Set<string>();
  const out: Record<string, unknown> = { id: "__multi__" };
  const first = items[0] as unknown as Record<string, unknown>;
  const keys = new Set(items.flatMap((i) => Object.keys(i)));
  for (const key of keys) {
    if (key === "id" || key === "x" || key === "y") continue;
    const same = items.every((i) => JSON.stringify((i as unknown as Record<string, unknown>)[key]) === JSON.stringify(first[key]));
    if (same) out[key] = first[key]; else { mixed.add(key); out[key] = undefined; }
  }
  out.type = items[0].type; out.x = 0; out.y = 0;
  return { item: out as unknown as DesignItem, mixed };
}

/** Normalises an angle to (-180, 180]. */
const norm = (deg: number) => { const r = ((deg + 180) % 360 + 360) % 360 - 180; return r === -180 ? 180 : r; };

/** The shared properties of several selected objects. Changing any of them changes all of them, as a single undo step. */
function MultiEdit({ items, props }: { items: DesignItem[]; props: Props }) {
  const { item, mixed } = mergeItems(items);
  const ids = items.map((i) => i.id);
  const multi: MultiInfo = { ids, mixed, allText: items.every((i) => i.type === "text"), allImage: items.every((i) => i.type === "image") };
  return (
    <ItemProperties multi={multi} item={item} fontLibrary={props.fontLibrary} imageTools={props.imageTools} onDuplicate={props.onDuplicate} onDelete={props.onDelete}
      onUpdate={(_id, patch, coalesce) => props.groups.onUpdateMany(ids, patch, `multi:${ids.length}:${coalesce ?? Object.keys(patch).join()}`)} />
  );
}

function MultiProperties({ count, onRotateBy, onDuplicate, onDelete, group, groups }: { group: { id: string; name: string } | null; groups: Props["groups"]; count: number; onRotateBy: (deg: number) => void; onDuplicate: () => void; onDelete: () => void }) {
  return (
    <>
      {group ? (
        <Section title="GROUP">
          <input className="property-input" value={group.name} aria-label="Group name" onChange={(e) => groups.onRename(group.id, e.target.value)} />
          <button className="button wide" onClick={groups.onUngroup}><Ungroup size={14} /> Ungroup</button>
          <p className="hint">Click a group to select all of it. <strong>Alt/Option-click</strong> or <strong>double-click</strong> an item to pick just that one. Drag the handles to resize the whole group, text included.</p>
        </Section>
      ) : groups.canGroup && (
        <Section title="GROUP">
          <button className="button wide first" onClick={groups.onGroup}><Group size={14} /> Group these {count} items</button>
          <p className="hint">A group moves, turns, scales, aligns and copies as one object. Shortcut: Ctrl/⌘+G.</p>
        </Section>
      )}
      <Section title="ROTATE AS GROUP">
        <div className="icon-row">
          <button title="Rotate group 90° counter-clockwise" aria-label="Rotate group 90° counter-clockwise" onClick={() => onRotateBy(-90)}><RotateCcw size={16} /></button>
          <button title="Rotate group 90° clockwise" aria-label="Rotate group 90° clockwise" onClick={() => onRotateBy(90)}><RotateCw size={16} /></button>
        </div>
        <p className="hint">Drag the round handle above the selection to turn it freely (Shift for 15° steps). Items turn together around the group’s center.</p>
      </Section>
      <p className="hint">Shift-click items or layers to adjust the selection, or turn on multi-select in the toolbar and just tap. Alignment is on the bar at the bottom of the canvas.</p>
      <div className="property-actions"><button onClick={onDuplicate}><Copy size={14} /> Duplicate</button><button className="danger" onClick={onDelete}><Trash2 size={14} /> Delete</button></div>
    </>
  );
}

function ItemProperties({ text: tx, cropState, multi, item, onUpdate, onDuplicate, onDelete, fontLibrary, imageTools, fitNote, instanceMode, onFitReview }: { text?: Props["text"]; cropState?: Props["crop"]; multi?: MultiInfo; instanceMode?: boolean; onFitReview?: () => void; fitNote?: { text: string; bad: boolean } | null; imageTools: ImageTools; item: DesignItem; onUpdate: Props["onUpdate"]; onDuplicate: () => void; onDelete: () => void; fontLibrary: FontLibrary }) {
  const patch = (p: Partial<DesignItem>, key?: string) => onUpdate(item.id, p, key ?? `prop:${item.id}:${Object.keys(p).join()}`);
  const [tokenMode, toggleTokenMode] = useTokenMode();
  const [convertAt, setConvertAt] = useState<{ x: number; y: number; w: number } | null>(null);
  const [tipsOpen, setTipsOpen] = useState(false);
  const convertRef = useRef<HTMLButtonElement>(null);
  const convert = (action: () => void) => { setConvertAt(null); action(); };
  // With several objects selected, `item` is a merge of them: values that differ are left blank and listed in `multi.mixed`.
  const isText = multi ? multi.allText : item.type === "text";
  const isImage = multi ? multi.allImage : item.type === "image";
  // Character styles: with a highlighted range the Typography section shows and changes just that range; otherwise the whole text.
  const ranged = !multi && !!tx && !item.field && item.type === "text" && !!tx.sel && tx.sel.id === item.id && tx.sel.to > tx.sel.from ? tx!.sel! : null;
  const styled = !multi && !item.field && item.type === "text" && (!!ranged || !!item.runs?.length) ? selectionStyle(item, ranged?.from ?? 0, ranged?.to ?? (item.text ?? "").length) : null;
  const view: DesignItem = styled ? { ...item, ...styled.style } : item;
  const mixedSet = styled && styled.mixed.size ? new Set([...(multi?.mixed ?? []), ...styled.mixed]) : multi?.mixed ?? NO_MIXED;
  const setChar = (change: CharStyle) => (multi || !tx ? patch(change as Partial<DesignItem>) : tx.onChar(item.id, change));
  const mixed = (k: string) => mixedSet.has(k);
  return (
    <MixedContext.Provider value={mixedSet}>
    <>
      {!multi && item.type !== "line" && <div className="convert-row">
        <button ref={convertRef} className="button wide with-chevron" aria-haspopup="menu" aria-expanded={!!convertAt} onClick={() => { const r = convertRef.current?.getBoundingClientRect(); setConvertAt(convertAt || !r ? null : { x: r.left, y: r.bottom + 4, w: r.width }); }}>
          <Shapes size={14} /> Convert to… <ChevronDown size={13} className="caret" />
        </button>
        {convertAt && (
          <>
            <div className="menu-scrim" onClick={() => setConvertAt(null)} />
            <div className="menu" role="menu" style={{ position: "fixed", left: convertAt.x, top: convertAt.y, minWidth: convertAt.w }}>
              {item.type !== "rect" && <button role="menuitem" onClick={() => convert(() => patch({ type: "rect", text: undefined, field: undefined, imageSource: undefined, assetId: undefined }, `kind:${item.id}`))}><Square size={14} /> <span>Shape</span></button>}
              {item.type !== "text" && <button role="menuitem" onClick={() => convert(() => patch({ type: "text", text: item.text ?? "Text", fontSize: item.fontSize ?? 11, color: item.color ?? "#34443d", weight: item.weight ?? 500, wrap: true, padding: item.padding ?? 0.08, imageSource: undefined, assetId: undefined }, `kind:${item.id}`))}><TextCursorInput size={14} /> <span>Text box</span></button>}
              {item.type !== "image" && <button role="menuitem" onClick={() => convert(() => patch({ type: "image", imageSource: defaultImageSource(imageTools.columns), text: undefined, field: undefined }, `kind:${item.id}`))}><ImageIcon size={14} /> <span>Photo box</span></button>}
            </div>
          </>
        )}
      </div>}

      {isText && (
        <>
          {!multi && <Section title="CONTENT">
            {/* The contents box is always here. Text linked to a field shows that field as a chip, and typing over it turns the link into ordinary text. */}
            <div className="token-box">
              <TokenEditor className="property-input textarea" value={item.field ? `{{${item.field.startsWith("__") ? fieldDisplayName(item.field) : item.field}}}` : item.text ?? ""}
                runs={item.field ? undefined : item.runs} fontScale={0} hold={tx?.sel?.id === item.id ? [tx.sel.from, tx.sel.to] : null}
                onSelect={(r) => tx?.onSelect(r && r[1] > r[0] ? { id: item.id, from: r[0], to: r[1] } : null)}
                onChange={(text, runs) => {
                  if (!item.field) { if (tx) tx.onText(item.id, text, runs); else patch({ text }); return; }
                  const whole = text.trim().match(/^\{\{\s*([^{}|#^/?]+?)\s*\}\}$/);
                  const named = whole && [...imageTools.columns, ...specialFields.map((f) => f.key)].find((f) => f === whole[1] || fieldDisplayName(f).toLowerCase() === whole[1].toLowerCase());
                  if (named) { if (named !== item.field) patch({ field: named, text: fieldDisplayName(named) }); } else patch({ field: undefined, text });
                }}
                mode={item.field ? "chips" : tokenMode} fields={imageTools.columns} ariaLabel="Text" placeholder="Enter text…" />
              <TokenModeToggle mode={tokenMode} onToggle={toggleTokenMode} />
            </div>
            {item.field && (
              <div className="binding-note"><span>Linked to <strong>{fieldDisplayName(item.field)}</strong>. Type to add your own wording around it.</span>
                <button className="link-button" onClick={() => patch({ field: undefined, text: fieldDisplayName(item.field!) })} title="Unlink and keep as static text"><Link2Off size={12} /> Unlink</button></div>
            )}
            {!item.field && (
              <>
                <button type="button" className="help-toggle" aria-expanded={tipsOpen} onClick={() => setTipsOpen((o) => !o)}><CircleHelp size={13} /> Writing tips <ChevronDown size={12} className="help-chevron" /></button>
                {tipsOpen && <div className="help-fold">
                  <p className="hint">Press Enter for a new line. Pick a field in the Fields drawer to link this text, or write your own wording with fields in double braces: <code>{"{{city}}, {{state}} {{zip}}"}</code>. Extra spaces tidy themselves.</p>
                  <p className="hint">Only when there is a value: <code>{"{{first}} {{last}}{{?title}}, {{title}}{{/}}"}</code>. Compare with <code>=</code> <code>!=</code> <code>contains</code> <code>starts</code> <code>ends</code> (add <code>!</code> to negate a word), put <code>~</code> before a quoted value to match loosely (ignoring spaces and punctuation), join with <code>and</code> / <code>or</code>, and use <code>{"{{else}}"}</code>: <code>{"{{?type = \"VIP\"}}★{{else}}·{{/}}"}</code>.</p>
                </div>}
                {mergeIssues(item.text ?? "", imageTools.columns).map((issue) => <p key={issue} className="hint warn">{issue}</p>)}
              </>
            )}
            <label className="check-row"><input type="checkbox" checked={item.wrap !== false} onChange={(e) => patch({ wrap: e.target.checked })} /> Wrap text to the box width</label>
          </Section>}
          <Section title="TYPOGRAPHY">
            {ranged && <div className="range-banner" role="status"><span>Styling the <strong>{ranged.to - ranged.from} selected character{ranged.to - ranged.from === 1 ? "" : "s"}</strong><small> Alignment and line height apply to their whole paragraphs.</small></span><button type="button" className="link-button" onClick={() => tx!.onSelect(null)}>Whole text</button></div>}
            {!ranged && styled && styled.mixed.size > 0 && <p className="hint">This text has different styles in places. A change here applies to all of it.</p>}
            <Pair label="Font" prop="fontFamily"><FontPicker value={view.fontFamily} library={fontLibrary} onPick={(family) => setChar({ fontFamily: family })} /></Pair>
            <div className="two-col spaced">
              <Pair label="Font size" prop="fontSize"><NumberField value={view.fontSize ?? 12} min={4} max={200} step={1} unit="pt" onChange={(n) => setChar({ fontSize: n })} /></Pair>
              <Pair label="Text color" prop="color"><span className="color-chip"><input type="color" aria-label="Text color" value={view.color ?? "#34443d"} onChange={(e) => setChar({ color: e.target.value })} /></span></Pair>
            </div>
            <div className="format-row">
              <Pair label="Weight" prop="weight">
                <select className="select" aria-label="Weight (bold)" value={mixed("weight") ? "mixed" : view.weight ?? 500} onChange={(e) => setChar({ weight: Number(e.target.value) })}>
                  {mixed("weight") && <option value="mixed" disabled hidden>Mixed</option>}
                  <option value="400">Regular</option><option value="500">Medium</option><option value="600">Semibold</option><option value="700">Bold</option><option value="800">Extra bold</option>
                </select>
              </Pair>
              <div className="style-buttons" role="group" aria-label="Text style">
                <button aria-label="Italic" title="Italic" aria-pressed={!!view.italic} onClick={() => setChar({ italic: !view.italic })}><Italic size={15} /><MixedDot prop="italic" /></button>
                <button aria-label="Underline" title="Underline" aria-pressed={!!view.underline} onClick={() => setChar({ underline: !view.underline })}><Underline size={15} /><MixedDot prop="underline" /></button>
                <button aria-label="All caps" title="All caps" aria-pressed={!!view.caps} onClick={() => setChar({ caps: !view.caps })}><CaseUpper size={15} /><MixedDot prop="caps" /></button>
              </div>
            </div>
            <div className="format-row">
              <Pair label="Alignment" prop="align">
                <div className="align-buttons" role="group" aria-label="Text alignment">
                  {([["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]] as const).map(([value, Icon]) => (
                    <button key={value} aria-label={`Align ${value}`} aria-pressed={!mixed("align") && (view.align ?? "left") === value} className={!mixed("align") && (view.align ?? "left") === value ? "active" : ""} onClick={() => setChar({ align: value })}><Icon size={15} /></button>
                  ))}
                </div>
              </Pair>
              <Pair label="Line height" prop="lineHeight"><NumberField value={view.lineHeight ?? 1.2} min={0.6} max={4} step={0.05} places={2} onChange={(n) => setChar({ lineHeight: n })} /></Pair>
            </div>
            <div className="two-col spaced">
              <Pair label="Tracking" prop="letterSpacing"><NumberField value={view.letterSpacing ?? 0} min={-200} max={1000} step={5} places={0} unit="‰" onChange={(v) => setChar({ letterSpacing: v })} /></Pair>
              <Pair label="Pair kerning" prop="kerning">
                <select className="select" aria-label="Pair kerning" value={mixed("kerning") ? "mixed" : item.kerning === false ? "off" : "on"} onChange={(e) => patch({ kerning: e.target.value === "off" ? false : undefined })}>
                  {mixed("kerning") && <option value="mixed" disabled hidden>Mixed</option>}
                  <option value="on">Auto</option><option value="off">Off</option>
                </select>
              </Pair>
            </div>
            <div className="two-col stack-narrow spaced">
              <Pair label="Autoscale" prop="autoFit">
                <select className="select" value={mixed("autoFit") ? "mixed" : item.autoFit ?? "off"} onChange={(e) => patch({ autoFit: e.target.value as DesignItem["autoFit"] })}>
                  {mixed("autoFit") && <option value="mixed" disabled hidden>Mixed</option>}
                  <option value="off">Fixed size</option>
                  <option value="shrink">Shrink to box</option>
                  <option value="width">One line</option>
                  <option value="fit">Fill the box</option>
                </select>
              </Pair>
              <Pair label="Overflow" prop="overflow">
                <select className="select" value={mixed("overflow") ? "mixed" : item.overflow ?? "spill"} onChange={(e) => patch({ overflow: e.target.value as DesignItem["overflow"] })}>
                  {mixed("overflow") && <option value="mixed" disabled hidden>Mixed</option>}
                  <option value="spill">Spill over</option>
                  <option value="clip">Clip</option>
                  <option value="cut">Truncate</option>
                  <option value="truncate">Truncate…</option>
                </select>
              </Pair>
            </div>
            <p className="hint">{(item.autoFit ?? "off") === "off" ? "Text stays at the size above." : item.autoFit === "shrink" ? "Text shrinks below the size above until it fits the box." : item.autoFit === "width" ? "Stays on one line and shrinks until it fits the width. Good for names." : "Text is sized to fill the box. Resize the box to change it."} If it still doesn’t fit: {({ spill: "it spills past the box", clip: "it is clipped at the box edge", cut: "whole words are dropped", truncate: "it is cut off with “…”" } as const)[item.overflow ?? "spill"]}.</p>
            {item.autoFit && item.autoFit !== "off" && (
              <div className="two-col spaced"><Pair label="Never smaller than" prop="minFontSize"><NumberField value={item.minFontSize ?? 4} min={2} max={200} step={0.5} places={1} unit="pt" onChange={(n) => patch({ minFontSize: n })} /></Pair></div>
            )}
            {fitNote && <p className={`hint ${fitNote.bad ? "warn" : ""}`}>{fitNote.text}{fitNote.bad && !instanceMode && <> <button className="link-button" onClick={onFitReview}>Review…</button></>}</p>}
          </Section>
        </>
      )}

      {isImage && !multi && <PictureSection item={item} patch={patch} tools={imageTools} />}
      {isImage && !multi && cropState && <CropSection item={item} patch={patch} active={cropState.id === item.id} onToggle={() => cropState.onToggle(item.id)} />}
      {isImage && <ImageColorSection item={item} patch={patch} />}
      {item.type === "line" ? <LineSection item={item} patch={patch} /> : <ShapeStyleSection item={item} patch={patch} />}
      <EffectsSection item={item} patch={patch} />
      {!instanceMode && !multi && <ConditionsSection item={item} patch={patch} fields={imageTools.columns} records={imageTools.records} record={imageTools.record} />}

      {item.type === "line" && !multi ? (() => {
        const { a, b } = linePoints(item);
        const move = (which: "a" | "b", axis: "x" | "y", value: number) => patch(lineFromPoints(which === "a" ? { ...a, [axis]: value } : a, which === "b" ? { ...b, [axis]: value } : b));
        return (
          <Section title="POSITION">
            <div className="two-col">
              <Pair label="Start X (inches)"><NumberField value={Number(a.x.toFixed(3))} onChange={(n) => move("a", "x", n)} /></Pair>
              <Pair label="Start Y (inches)"><NumberField value={Number(a.y.toFixed(3))} onChange={(n) => move("a", "y", n)} /></Pair>
              <Pair label="End X (inches)"><NumberField value={Number(b.x.toFixed(3))} onChange={(n) => move("b", "x", n)} /></Pair>
              <Pair label="End Y (inches)"><NumberField value={Number(b.y.toFixed(3))} onChange={(n) => move("b", "y", n)} /></Pair>
            </div>
            <p className="hint">Drag either end on the canvas to move it. Hold Shift to keep the angle to 15° steps.</p>
          </Section>
        );
      })() : (
      <Section title="POSITION & SIZE">
        <div className="two-col">
          {!multi && <Pair label="X"><NumberField value={item.x} onChange={(n) => patch({ x: n })} /></Pair>}
          {!multi && <Pair label="Y"><NumberField value={item.y} onChange={(n) => patch({ y: n })} /></Pair>}
          <Pair label="Width" prop="w"><NumberField value={item.w} min={0.01} onChange={(n) => patch({ w: n })} /></Pair>
          <Pair label="Height" prop="h"><NumberField value={item.h} min={0.01} onChange={(n) => patch({ h: n })} /></Pair>
        </div>
        {!multi && <div className="rotation-row">
          <Pair label="Rotation"><NumberField value={item.rotation ?? 0} min={-360} max={360} step={1} places={1} unit="°" onChange={(n) => patch({ rotation: n })} /></Pair>
          <button title="Rotate 90° counter-clockwise" aria-label="Rotate 90° counter-clockwise" onClick={() => patch({ rotation: norm((item.rotation ?? 0) - 90) }, `rot:${item.id}`)}><RotateCcw size={16} /></button>
          <button title="Rotate 90° clockwise" aria-label="Rotate 90° clockwise" onClick={() => patch({ rotation: norm((item.rotation ?? 0) + 90) }, `rot:${item.id}`)}><RotateCw size={16} /></button>
        </div>}
      </Section>
      )}

      {!instanceMode && !multi && <div className="property-actions">
        <button onClick={onDuplicate}><Copy size={14} /> Duplicate</button>
        <button onClick={() => onUpdate(item.id, { locked: !item.locked })}>{item.locked ? <Unlock size={14} /> : <Lock size={14} />} {item.locked ? "Unlock" : "Lock"}</button>
        <button className="danger" onClick={onDelete}><Trash2 size={14} /> Delete</button>
      </div>}
    </>
    </MixedContext.Provider>
  );
}

function TemplateSetup({ templateWidth, templateHeight, bleed, bleedInfo, onBleed, templateMargins, onTemplateMargins, onTemplateSize, onPreset, variants, sheet }: Props) {
  return (
    <>
      <VariantsSection {...variants} />
      <Section title="TEMPLATE SIZE">
        <div className="two-col">
          <Pair label="Width"><NumberField value={templateWidth} min={0.1} step={0.05} unit="in" onChange={(n) => onTemplateSize(n, templateHeight)} /></Pair>
          <Pair label="Height"><NumberField value={templateHeight} min={0.1} step={0.05} unit="in" onChange={(n) => onTemplateSize(templateWidth, n)} /></Pair>
        </div>
      </Section>
      <Section title="MARGINS" defaultOpen={false} spark={{ id: "margins", title: "Safe area", text: "A dashed guide showing how far from the edge to keep text. It never prints, and objects can snap to it." }}>
        <div className="two-col">
          {(["top", "right", "bottom", "left"] as const).map((side) => {
            const m = templateMargins ?? { top: 0, right: 0, bottom: 0, left: 0 };
            return <Pair key={side} label={side[0].toUpperCase() + side.slice(1)}><NumberField value={m[side]} min={0} step={0.05} unit="in" onChange={(n) => onTemplateMargins({ ...m, [side]: n })} /></Pair>;
          })}
        </div>
        <p className="hint">A dashed violet guide on the template marks the safe area. It never prints.</p>
      </Section>
      <Section title="BLEED" defaultOpen={false} spark={{ id: "bleed", title: "Bleed", text: "Lets artwork run past the cut edge so a slightly off cut leaves no white sliver. Avery sheets use the largest amount that fits." }}>
        {(() => {
          const b: Bleed = bleed ?? { amount: 0, auto: false, policy: "limit" };
          const set = (change: Partial<Bleed>) => onBleed({ ...b, ...change });
          const shown = !bleed ? 0 : b.auto ? bleedInfo.max : b.amount;
          return (
            <>
              <Pair label="Bleed (inches)">
                <NumberField value={shown} min={0} step={0.0625} places={3} onChange={(n) => set({ amount: n, auto: false })} />
              </Pair>
              <label className="check-row bleed-auto"><input type="checkbox" checked={!!bleed && b.auto} onChange={(e) => set({ auto: e.target.checked, amount: e.target.checked ? b.amount : Math.min(b.amount || bleedInfo.max, bleedInfo.max) })} /> Automatic: the largest that fits</label>
              {!bleedInfo.standard && !bleedInfo.custom && !b.auto && (
                <div className="bleed-policy" role="radiogroup" aria-label="If the bleed does not fit">
                  <span>If the bleed doesn't fit the layout:</span>
                  <label className="check-row"><input type="radio" name="bleed-policy" checked={b.policy === "limit"} onChange={() => set({ policy: "limit" })} /> Limit the bleed to the gap</label>
                  <label className="check-row"><input type="radio" name="bleed-policy" checked={b.policy === "grow"} onChange={() => set({ policy: "grow" })} /> Widen the gaps to make room</label>
                </div>
              )}
              <p className="hint">
                {bleedInfo.max > 0
                  ? <>Most the layout holds: <strong>{inchLabel(bleedInfo.max)}</strong>, {bleedInfo.edgeLimited ? "the room to the edge of the page" : "half the space between the closest cards"}. </>
                  : <>There is no room for bleed: the cards touch each other or the page edge. </>}
                {bleedInfo.custom ? "On a hand-arranged page the bleed is always held to that." : bleedInfo.standard ? "Avery sheets always keep the bleed inside that." : b.auto ? "" : b.policy === "grow" ? "The gaps on the page layout widen to fit what you enter." : "A larger number is held to that."}{!b.auto && bleed && b.amount > bleedInfo.max + 0.0005 && bleedInfo.effective < b.amount - 0.0005 && <> You entered {inchLabel(b.amount)}.</>}
                {bleedInfo.effective > 0 && <> Printing with <strong>{inchLabel(bleedInfo.effective)}</strong> of bleed. A dashed orange line on the template shows where it ends; extend artwork to it.</>}
              </p>
            </>
          );
        })()}
      </Section>
      <StockPicker templateWidth={templateWidth} templateHeight={templateHeight} sheet={sheet} onPreset={onPreset} />
    </>
  );
}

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

function PageSetup({ onEditCopies, pages, shared, onShared, cards, templateWidth, templateHeight, onPreset, sheet, onSheet, pageCount, overflow, fields, onAudit, auditCount, editedList, onJumpInstance, onResetInstanceById, printer, onCalibrationSheet }: Props) {
  const size = sheet.pageWidth === 8.5 && sheet.pageHeight === 11 ? "letter" : sheet.pageWidth === 8.27 && sheet.pageHeight === 11.69 ? "a4" : "custom";
  const card = cards.selected;
  return (
    <>
      {card && (
        <Section title="SELECTED CARD">
          {onEditCopies && <button type="button" className="button wide" onClick={onEditCopies}><PencilLine size={14} /> Edit this record’s copy</button>}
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
        {editedList.length === 0 ? <p className="hint first">Turn on <strong>Override</strong> in the toolbar, then click or double-click anything on a sheet to change just that record — a name, a photo, a color.</p> : (
          <div className="edited-list">
            {editedList.slice(0, 40).map((e) => (
              <div key={e.recordId} className="edited-row">
                <button className="edited-jump" onClick={() => onJumpInstance(e.recordId)} title="Show on the sheet">{e.label}{e.off && <em> · switched off</em>}</button>
                <button className="mini-button" aria-label={`Discard edits for ${e.label}`} title="Discard these edits" onClick={() => onResetInstanceById(e.recordId)}><X size={13} /></button>
              </div>
            ))}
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
