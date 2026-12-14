import { Group, Repeat, Ungroup, Copy, RotateCcw, RotateCw, Trash2 } from "lucide-react";
import type { DesignItem } from "../../types";
import { Section } from "../Fields";
import type { Props, MultiInfo } from "./types";
import { NO_MIXED } from "./types";
import type { TextSel } from "./types";
import { mergeItems } from "../../lib/multi";
import { ItemProperties } from "./ObjectProperties";

/** The shared properties of several selected objects. Changing any of them changes all of them, as a single undo step. */
export function MultiEdit({ items, props }: { items: DesignItem[]; props: Props }) {
  const { item, mixed } = mergeItems(items);
  const ids = items.map((i) => i.id);
  const multi: MultiInfo = { ids, mixed, allText: items.every((i) => i.type === "text"), allImage: items.every((i) => i.type === "image") };
  return (
    <ItemProperties multi={multi} item={item} fontLibrary={props.fontLibrary} imageTools={props.imageTools} onDuplicate={props.onDuplicate} onDelete={props.onDelete}
      onUpdate={(_id, patch, coalesce) => props.groups.onUpdateMany(ids, patch, `multi:${ids.length}:${coalesce ?? Object.keys(patch).join()}`)} />
  );
}

export function MultiProperties({ count, onRotateBy, onDuplicate, onDelete, group, groups }: { group: { id: string; name: string } | null; groups: Props["groups"]; count: number; onRotateBy: (deg: number) => void; onDuplicate: () => void; onDelete: () => void }) {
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
      <Section title="REPEAT">
        <button className="button wide" onClick={groups.onRepeat}><Repeat size={14} /> Repeat these {count} items</button>
        <p className="hint">Copies them evenly along a line or around a circle. Spacing and count are set on the repeater.</p>
      </Section>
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
