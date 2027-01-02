import { useRef, useState } from "react";
import { ChevronDown, ChevronsUpDown, Database, Eye, EyeOff, FileImage, Filter, Group, Hash, Lock, Minus, PieChart, QrCode, Square, Type, Unlock } from "lucide-react";
import type { DesignItem } from "../types";
import { fieldDisplayName } from "../lib/data";
import { isLinked } from "./ItemShape";
import { pathOf } from "../lib/groups";

export const kindIcon = (item: DesignItem, size = 14) =>
  item.type === "text" ? (item.field?.startsWith("__") ? <Hash size={size} /> : <Type size={size} />) : item.type === "image" ? <FileImage size={size} /> : item.type === "line" ? <Minus size={size} /> : item.type === "code" ? <QrCode size={size} /> : item.type === "repeater" ? <PieChart size={size} /> : <Square size={size} />;
export const layerLabel = (item: DesignItem) => (item.name?.trim() ? item.name.trim() : item.field ? fieldDisplayName(item.field) : item.text || item.assetName || (item.type === "rect" ? "Shape" : item.type === "line" ? "Line" : item.type === "repeater" ? "Repeater" : item.type === "code" ? (item.code?.symbology === "code128" ? "Barcode" : "QR code") : "Item"));

type Props = {
  items: DesignItem[];
  selectedItems: DesignItem[];
  onSelect: (ids: string[]) => void;
  onUpdate: (id: string, patch: Partial<DesignItem>) => void;
  onUpdateMany: (ids: string[], patch: Partial<DesignItem>) => void;
  /** Drag-and-drop: put `id` above/below `targetId`. */
  onReorder: (id: string, targetId: string, above: boolean, asGroup: boolean) => void;
  /** Drag an object onto a repeater to add it to what the repeater repeats, or one repeated object out of it, next to another layer. */
  onIntoRepeater?: (id: string, asGroup: boolean, repeaterId: string) => void;
  onOutOfRepeater?: (repeaterId: string, childId: string, targetId: string, above: boolean) => void;
  onRenameGroup: (groupId: string, name: string) => void;
  /** Hand-editing one record's copy: groups aren't offered. */
  flat: boolean;
  /** Multi-select mode (the toolbar toggle): tapping a layer adds it to, or takes it out of, the selection. */
  multi?: boolean;
  /** Step inside a repeater (optionally onto one of the objects it repeats). */
  onEditRepeater?: (id: string, childId?: string) => void;
  /** Right-click on a layer row (mouse only). */
  onItemContextMenu?: (event: React.MouseEvent, item: DesignItem) => void;
};

/** Every object in the design, front to back: select, show/hide, lock, and drag to restack. A global view, not a property of one object. */
export function LayersPanel({ items, selectedItems, onSelect, onUpdate, onUpdateMany, onReorder, onIntoRepeater, onOutOfRepeater, onRenameGroup, flat: flatLayers, multi, onEditRepeater, onItemContextMenu }: Props) {
  // Double-click or double-tap a name to rename it. An empty name goes back to the automatic one.
  const [renaming, setRenaming] = useState<{ key: string; value: string } | null>(null);
  const lastTap = useRef<{ key: string; at: number } | null>(null);
  const tapName = (key: string, begin: string) => (e: React.MouseEvent) => {
    const now = Date.now();
    if (lastTap.current?.key === key && now - lastTap.current.at < 400) { e.stopPropagation(); lastTap.current = null; setRenaming({ key, value: begin }); }
    else lastTap.current = { key, at: now };
  };
  const nameEditor = (key: string, commit: (name: string) => void) => (
    <input className="layer-rename" autoFocus value={renaming?.value ?? ""} aria-label="Layer name" spellCheck={false}
      onChange={(e) => setRenaming({ key, value: e.target.value })} onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}
      onFocus={(e) => e.currentTarget.select()}
      onBlur={() => { if (renaming?.key === key) commit(renaming.value.trim()); setRenaming(null); }}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.currentTarget as HTMLInputElement).blur(); } else if (e.key === "Escape") { e.preventDefault(); setRenaming(null); } }} />
  );
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [openRepeaters, setOpenRepeaters] = useState<Set<string>>(new Set()); // repeaters start folded; their twirldown shows what they repeat
  // Drag a layer by its grip: the row under the pointer shows a line where it will land.
  const [drag, setDrag] = useState<{ id: string; over: string; above: boolean; into?: string } | null>(null);
  const dropClass = (rowId: string) => (drag && drag.over === rowId && drag.id !== rowId ? (drag.into === rowId ? " drop-into" : drag.above ? " drop-above" : " drop-below") : "");
  /** `from` is set when dragging one of a repeater's own objects: dropping it on another layer takes it out. */
  const startDrag = (id: string, asGroup: boolean, from?: string) => (event: React.PointerEvent) => {
    event.preventDefault(); event.stopPropagation();
    const target = (e: PointerEvent) => {
      const row = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>("[data-layer-id]");
      if (!row) return null;
      const rect = row.getBoundingClientRect();
      const rep = row.dataset.repeater;
      // On a repeater (its middle, or any of the objects listed under it) the drop adds to it; at its top or bottom edge it restacks.
      const into = rep && (row.classList.contains("nested") || (e.clientY > rect.top + rect.height * 0.3 && e.clientY < rect.bottom - rect.height * 0.3)) ? rep : undefined;
      return { over: row.dataset.layerId!, above: e.clientY < rect.top + rect.height / 2, into };
    };
    document.body.classList.add("scrubbing");
    let last: { over: string; above: boolean; into?: string } | null = null;
    const move = (e: PointerEvent) => { last = target(e); setDrag(last ? { id, ...last } : null); };
    const up = () => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      document.body.classList.remove("scrubbing");
      setDrag(null);
      // The list is drawn top (front) to bottom (back), so "above" in the list means later in the stacking order.
      if (!last) return;
      if (from) { if (last.over !== from) onOutOfRepeater?.(from, id, last.over, last.above); return; }
      if (last.into && last.into !== id) onIntoRepeater?.(id, asGroup, last.into);
      else if (last.over !== id) onReorder(id, last.over, last.above, asGroup);
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  };

  return (
    <div className="layer-list">
      {(() => {
        const pick = (ids: string[], e: React.MouseEvent) => { if (multi || e.shiftKey || e.metaKey || e.ctrlKey) { const have = selectedItems.map((x) => x.id); onSelect(ids.every((id) => have.includes(id)) ? have.filter((id) => !ids.includes(id)) : [...new Set([...have, ...ids])]); } else { onSelect(ids); } };
        const itemRow = (item: DesignItem, depth: number): React.ReactNode => {
          const inside = item.type === "repeater" ? item.repeater?.source : undefined;
          const twirl = !!inside?.length && !flatLayers;
          const opened = twirl && openRepeaters.has(item.id);
          const row = (
          <div key={item.id} data-layer-id={item.id} data-repeater={inside?.length ? item.id : undefined} style={depth ? { paddingLeft: 10 + 16 * depth } : undefined} className={`${selectedItems.some((x) => x.id === item.id) ? "layer-row selected" : "layer-row"}${twirl ? " group" : ""}${dropClass(item.id)}`} onClick={(e) => pick([item.id], e)} onContextMenu={(e) => { if (onItemContextMenu && (e.nativeEvent as PointerEvent).pointerType !== "touch") { e.preventDefault(); onItemContextMenu(e, item); } }}>
            {twirl && <button className="mini-button chev" aria-label={opened ? "Collapse repeater" : "Expand repeater"} onClick={(e) => { e.stopPropagation(); setOpenRepeaters((o) => { const n = new Set(o); if (n.has(item.id)) n.delete(item.id); else n.add(item.id); return n; }); }}><ChevronDown size={13} style={{ transform: opened ? undefined : "rotate(-90deg)" }} /></button>}
            <span className="layer-kind">{kindIcon(item, 13)}</span>
            <span className="layer-label" onClick={tapName(item.id, layerLabel(item))} title="Double-tap to rename">{renaming?.key === item.id ? nameEditor(item.id, (name) => onUpdate(item.id, { name: name || undefined })) : layerLabel(item)}{isLinked(item) ? <Database size={11} className="layer-linked" aria-label="Linked to your data" /> : null}{item.reference ? <em className="ref-tag">reference</em> : null}{item.rules?.length ? <Filter size={11} className="layer-rules" aria-label="Has conditional rules" /> : null}</span>
            <button className="mini-button" title={item.visible === false ? "Show" : "Hide"} onClick={(e) => { e.stopPropagation(); onUpdate(item.id, { visible: item.visible === false }); }}>{item.visible === false ? <EyeOff size={13} /> : <Eye size={13} />}</button>
            <button className="mini-button" title={item.locked ? "Unlock" : "Lock"} onClick={(e) => { e.stopPropagation(); onUpdate(item.id, { locked: !item.locked }); }}>{item.locked ? <Lock size={13} /> : <Unlock size={13} />}</button>
            <span className="layer-grip" title="Drag to change the stacking order" aria-label="Drag to reorder" role="button" onClick={(e) => e.stopPropagation()} onPointerDown={startDrag(item.id, false)}><ChevronsUpDown size={14} /></span>
          </div>
          );
          if (!opened) return row;
          // What the repeater repeats: tapping one steps inside the repeater with that object selected.
          return [row, ...inside!.map((child) => (
            <div key={`${item.id}:${child.id}`} data-layer-id={item.id} data-repeater={item.id} className={`layer-row nested${dropClass(item.id) && drag?.into === item.id ? " drop-into" : ""}`} onClick={() => onEditRepeater?.(item.id, child.id)} title="Edit inside the repeater">
              <span className="layer-kind">{kindIcon(child, 13)}</span>
              <span className="layer-label">{layerLabel(child)}</span>
              {inside!.length > 1 && <span className="layer-grip" title="Drag out of the repeater, onto another layer" aria-label="Drag out of the repeater" role="button" onClick={(e) => e.stopPropagation()} onPointerDown={startDrag(child.id, false, item.id)}><ChevronsUpDown size={14} /></span>}
            </div>
          ))];
        };
        const rows: React.ReactNode[] = [];
        const seen = new Set<string>();
        const indent = (depth: number): React.CSSProperties | undefined => (depth ? { paddingLeft: 10 + 16 * depth } : undefined);
        // Groups can hold groups: each level lists the objects in front-to-back order, and a group row opens onto the next level down.
        const level = (list: DesignItem[], depth: number) => {
          for (const item of list) {
            const path = pathOf(item);
            if (path.length <= depth || flatLayers) { rows.push(itemRow(item, depth)); continue; }
            const g = path[depth];
            if (seen.has(g.id)) continue;
            seen.add(g.id);
            const members = list.filter((m) => pathOf(m)[depth]?.id === g.id);
            const ids = members.map((m) => m.id);
            const open = !collapsed.has(g.id);
            const allHidden = members.every((m) => m.visible === false), allLocked = members.every((m) => m.locked);
            rows.push(
              <div key={`g-${g.id}`} data-layer-id={ids[0]} style={indent(depth)} className={`${ids.every((id) => selectedItems.some((x) => x.id === id)) ? "layer-row group selected" : "layer-row group"}${dropClass(ids[0])}`} onClick={(e) => pick(ids, e)}>
                <button className="mini-button chev" aria-label={open ? "Collapse group" : "Expand group"} onClick={(e) => { e.stopPropagation(); setCollapsed((c) => { const n = new Set(c); if (n.has(g.id)) n.delete(g.id); else n.add(g.id); return n; }); }}><ChevronDown size={13} style={{ transform: open ? undefined : "rotate(-90deg)" }} /></button>
                <span className="layer-kind"><Group size={13} /></span>
                <span className="layer-label" onClick={tapName(`g-${g.id}`, g.name ?? "Group")} title="Double-tap to rename">{renaming?.key === `g-${g.id}` ? nameEditor(`g-${g.id}`, (name) => onRenameGroup(g.id, name || "Group")) : <>{g.name ?? "Group"} <em>{members.length}</em></>}</span>
                <button className="mini-button" title={allHidden ? "Show group" : "Hide group"} onClick={(e) => { e.stopPropagation(); onUpdateMany(ids, { visible: allHidden }); }}>{allHidden ? <EyeOff size={13} /> : <Eye size={13} />}</button>
                <button className="mini-button" title={allLocked ? "Unlock group" : "Lock group"} onClick={(e) => { e.stopPropagation(); onUpdateMany(ids, { locked: !allLocked }); }}>{allLocked ? <Lock size={13} /> : <Unlock size={13} />}</button>
                {depth === 0 && <span className="layer-grip" title="Drag to change the stacking order" aria-label="Drag group to reorder" role="button" onClick={(e) => e.stopPropagation()} onPointerDown={startDrag(ids[0], true)}><ChevronsUpDown size={14} /></span>}
              </div>,
            );
            if (open) level(members, depth + 1);
          }
        };
        level([...items].reverse(), 0);
        return rows;
      })()}
      {!items.length && <p className="empty-note">Nothing on this template yet.</p>}
    </div>
  );
}
