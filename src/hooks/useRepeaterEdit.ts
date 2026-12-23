import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import type { DesignItem } from "../types";
import { uid } from "../lib/data";
import { firstCopyOrigin } from "../lib/repeater";

type Options = {
  history: { set: (update: (list: DesignItem[]) => DesignItem[], opts?: { coalesce?: string }) => void };
  items: DesignItem[];
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  /** Editing ends when the person leaves the template view. */
  active: boolean;
};

type Editing = { base: DesignItem; origin: { x: number; y: number }; ids: string[] };
const r4 = (n: number) => Math.round(n * 10000) / 10000;

/**
 * "Dive inside" a repeater: its objects come out onto the page, where they are ordinary objects you can move, resize and style,
 * while a faded copy of the whole repeater, drawn from them, shows every other copy changing with them. Done packs them back up.
 */
export function useRepeaterEdit({ history, items, setSelectedIds, active }: Options) {
  const [editing, setEditing] = useState<Editing | null>(null);

  const enter = (id: string) => {
    const item = items.find((i) => i.id === id);
    const source = item?.repeater?.source;
    if (!item || !source?.length) return;
    const origin = firstCopyOrigin(item);
    const children = source.map((s) => ({ ...s, id: uid(), x: r4(s.x + origin.x), y: r4(s.y + origin.y) }));
    history.set((list) => { const at = list.findIndex((i) => i.id === id); return at < 0 ? list : [...list.slice(0, at), ...children, ...list.slice(at + 1)]; });
    setEditing({ base: item, origin, ids: children.map((c) => c.id) });
    setSelectedIds(children.map((c) => c.id));
  };

  /** The objects as source for a repeater, from the top-left of the first copy. */
  const sourceFrom = (kids: DesignItem[], origin: { x: number; y: number }) =>
    kids.map((c) => ({ ...c, x: r4(c.x - origin.x), y: r4(c.y - origin.y), groupId: undefined, groupName: undefined, locked: undefined }));

  const exit = () => {
    if (!editing) return;
    const { base, origin, ids } = editing;
    setEditing(null);
    const kids = items.filter((i) => ids.includes(i.id));
    if (!kids.length) return;
    let source = sourceFrom(kids, origin);
    // Objects moved up or left of the copy's corner would sit outside its measured size, so the corner moves with them.
    const mx = Math.min(0, ...source.map((s) => s.x)), my = Math.min(0, ...source.map((s) => s.y));
    source = source.map((s) => ({ ...s, x: r4(s.x - mx), y: r4(s.y - my) }));
    const repacked: DesignItem = { ...base, x: r4(base.x + mx), y: r4(base.y + my), repeater: { ...base.repeater!, source } };
    history.set((list) => { const at = list.findIndex((i) => ids.includes(i.id)); const rest = list.filter((i) => !ids.includes(i.id)); return at < 0 ? [...rest, repacked] : [...rest.slice(0, at), repacked, ...rest.slice(at)]; });
    setSelectedIds([base.id]);
  };

  // Leaving the template view ends the editing, and so does deleting everything inside.
  useEffect(() => { if (editing && !active) exit(); }); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (editing && !items.some((i) => editing.ids.includes(i.id))) setEditing(null); }, [items, editing]);

  /** A faded copy of the whole repeater, drawn from the objects as they are now. */
  const ghost = useMemo<DesignItem | null>(() => {
    if (!editing) return null;
    const kids = items.filter((i) => editing.ids.includes(i.id));
    return kids.length ? { ...editing.base, id: "__ghost", repeater: { ...editing.base.repeater!, source: sourceFrom(kids, editing.origin) } } : null;
  }, [editing, items]);

  return { editing: !!editing, ghost, enter, exit };
}
