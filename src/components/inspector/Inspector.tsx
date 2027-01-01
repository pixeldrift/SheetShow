import { kindIcon } from "../LayersPanel";
import { FileText, LayoutTemplate, Group, Repeat, Ungroup, ChevronRight, Layers, PencilLine } from "lucide-react";
import type { Sheet } from "../../types";
import { fieldDisplayName } from "../../lib/data";
import type { Props, MultiInfo } from "./types";
import { NO_MIXED } from "./types";
import type { TextSel } from "./types";
import { MultiEdit, MultiProperties } from "./MultiSelection";
import { ItemProperties } from "./ObjectProperties";
import { TemplateSetup } from "./TemplateProperties";
import { PageSetup } from "./PageProperties";

export function Inspector(props: Props) {
  const { workspace, items, selectedItems, onSelect, onUpdate, onClose } = props;
  const selected = selectedItems.length === 1 ? selectedItems[0] : null;
  // The header names what the drawer is showing: the selected object, the template, or the page.
  const head = selectedItems.length > 1
    ? { icon: props.groups.wholeGroup ? <Group size={16} /> : <Layers size={16} />, title: props.groups.wholeGroup ? `Group · ${selectedItems[0].groupName ?? ""}` : `${selectedItems.length} objects`, sub: props.groups.wholeGroup ? "Moves and resizes as one" : "Selected together" }
    : selected
      ? { icon: kindIcon(selected, 16), title: selected.name?.trim() || (selected.type === "text" ? "Text" : selected.type === "image" ? "Picture" : selected.type === "line" ? "Line" : selected.type === "repeater" ? "Repeater" : selected.type === "code" ? (selected.code?.symbology === "code128" ? "Barcode" : "QR code") : "Shape"), sub: selected.field ? `Linked to ${fieldDisplayName(selected.field)}` : selected.type === "image" ? (selected.imageSource ? "Different for each record" : "One picture") : selected.type === "text" ? "Typed text" : selected.type === "line" ? "Two ends, color and style" : selected.type === "repeater" ? "Copies spaced evenly around a circle or along a line" : selected.type === "code" ? "What it says and how it looks" : "Fill, border and corners" }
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
          <MultiProperties items={selectedItems} group={props.groups.wholeGroup ? { id: selectedItems[0].groupId!, name: selectedItems[0].groupName ?? "" } : null} groups={props.groups} count={selectedItems.length} onRotateBy={props.onRotateBy} onDuplicate={props.onDuplicate} onDelete={props.onDelete} />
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
            {!props.instance && selected.type !== "repeater" && !selected.groupId && (
              <div className="override-row"><button type="button" className="button wide" onClick={props.groups.onRepeat}><Repeat size={14} /> Repeat this object</button></div>
            )}
            {props.override && (
              <div className="override-row">
                <button type="button" className={`button wide${props.override.active ? " primary" : ""}`} onClick={props.override.onToggle}><PencilLine size={14} /> {props.override.active ? "Exit override mode" : "Override this record"}</button>
                {!props.override.active && <p className="hint">Change the text, color or size for this record only. The template and your data stay as they are.</p>}
              </div>
            )}
            {props.instance && (
              <div className="banner">
                <span><strong>Override mode.</strong> Changes you make here apply to this record only. The template and your data are untouched. Exiting keeps them.</span>
                <div className="banner-actions">
                  {props.instance.onShowOverrides && <button className="button" disabled={!props.instance.editedCount} onClick={props.instance.onShowOverrides}>Select overridden objects{props.instance.editedCount ? ` (${props.instance.editedCount})` : ""}</button>}
                  <button className="button" onClick={props.instance.onResetInstance}>Discard override</button>
                </div>
              </div>
            )}
          <ItemProperties onRelease={props.groups.onRelease} onCopiesToLayers={props.groups.onCopiesToLayers} onEditRepeater={props.groups.onEditRepeater} text={props.text} cropState={props.crop} item={selected} onUpdate={onUpdate} onDuplicate={props.onDuplicate} onDelete={props.onDelete} fontLibrary={props.fontLibrary} imageTools={props.imageTools} fitNote={props.fitNote} instanceMode={!!props.instance} onFitReview={() => props.onAudit(selected!.id)} />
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
