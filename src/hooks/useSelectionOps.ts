import { useState, type Dispatch, type SetStateAction } from "react";
import type { DesignItem, RecordRow } from "../types";
import { cloneItems, expandToGroups, groupItems, moveLayerTo, nextGroupName, renameGroup as renameGroupIn, reorderSelection, ungroupItems, unitsOf, type ArrangeMode } from "../lib/groups";
import { aabb, alignItems, boundsOf, centerOf, distributeItems, rotateAbout, type AlignMode, type Transform } from "../lib/align";
import { removeItems, transformItems } from "../lib/items";
import { itemFrame } from "../components/ItemShape";
import { PX_PER_IN, uid } from "../lib/data";
import { addToRepeater, copiesToLayers, releaseRepeater, sourceSize, takeOutOfRepeater } from "../lib/repeater";

type Options = {
  history: { set: (update: (list: DesignItem[]) => DesignItem[], opts?: { coalesce?: string }) => void };
  items: DesignItem[];
  selectedItems: DesignItem[];
  selectedIds: string[];
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  setWorkspace: (w: "template" | "layout") => void;
  template: { width: number; height: number };
  currentRecord: RecordRow;
  meta: Parameters<typeof itemFrame>[2];
  addItems: (added: DesignItem[]) => void;
};

/** What can be done with the selected objects: clipboard, groups, rotation, alignment, box-select and layer order. */
export function useSelectionOps({ history, items, selectedItems, selectedIds, setSelectedIds, setWorkspace, template, currentRecord, meta, addItems }: Options) {
  const [clipboard, setClipboard] = useState<DesignItem[]>([]);
  const deleteSelected = () => {
    if (!selectedIds.length) return;
    history.set((list) => removeItems(list, selectedIds));
    setSelectedIds([]);
  };
  const copySelected = () => { if (selectedItems.length) setClipboard(selectedItems.map((item) => ({ ...item }))); };
  const cutSelected = () => { copySelected(); deleteSelected(); };
  const cloneOffset = (list: DesignItem[]) => cloneItems(list, 0.12, 0.12); // each copied group becomes its own new group
  const pasteItems = () => {
    if (!clipboard.length) return;
    const pasted = cloneOffset(clipboard);
    setClipboard(pasted); // successive pastes cascade
    addItems(pasted);
    setWorkspace("template");
  };
  const duplicateSelected = () => { if (selectedItems.length) addItems(cloneOffset(selectedItems)); };


  // ── Groups ──────────────────────────────────────────────────────────────
  const selectedGroupIds = [...new Set(selectedItems.flatMap((i) => (i.groupId ? [i.groupId] : [])))];
  /** The selection is exactly one whole group. */
  const wholeGroup = selectedGroupIds.length === 1 && selectedItems.length > 1 && items.filter((i) => i.groupId === selectedGroupIds[0]).length === selectedItems.length;
  const canGroup = selectedItems.length > 1 && !wholeGroup;
  const canUngroup = selectedGroupIds.length > 0;
  const groupSelected = () => { if (selectedItems.length > 1) history.set((list) => groupItems(list, selectedIds, nextGroupName(list))); };
  const ungroupSelected = () => history.set((list) => ungroupItems(list, selectedIds));
  /** Put the selected objects into a repeater: one object that copies them along a line (or around a circle). Release brings them back. */
  const repeatSelected = () => {
    if (!selectedItems.length) return;
    const minX = Math.min(...selectedItems.map((i) => i.x)), minY = Math.min(...selectedItems.map((i) => i.y));
    const source = selectedItems.map((i) => ({ ...i, x: Number((i.x - minX).toFixed(4)), y: Number((i.y - minY).toFixed(4)), groupId: undefined, groupName: undefined, inner: undefined, locked: undefined }));
    const size = sourceSize(source);
    const id = uid();
    const gap = 0.1, count = 4;
    const repeater: DesignItem = { id, type: "repeater", x: minX, y: minY, w: Number((size.w * count + gap * (count - 1)).toFixed(3)), h: size.h, name: "Repeater", visible: true, repeater: { mode: "linear", shape: "objects", place: "gap", count, gap, inner: 0, source } };
    history.set((list) => [...removeItems(list, selectedIds), repeater]);
    setSelectedIds([id]);
  };
  /** Release: stop being a repeater and go back to the original shapes (a group when there are several). */
  const releaseSelected = () => {
    const item = selectedItems.length === 1 ? selectedItems[0] : undefined;
    if (!item?.repeater?.source) return;
    const r = releaseRepeater(items, item.id, nextGroupName(items), uid);
    history.set(() => r.list);
    setSelectedIds(r.ids);
  };
  /** Copies to layers: every copy as ordinary objects, each repeat its own group when it has several shapes. */
  const copiesToLayersSelected = () => {
    const item = selectedItems.length === 1 ? selectedItems[0] : undefined;
    if (!item?.repeater?.source) return;
    const base = item.name && item.name !== "Repeater" ? item.name : "Repeat";
    const r = copiesToLayers(items, item.id, (n) => (n ? `${base} ${n}` : base), uid);
    history.set(() => r.list);
    setSelectedIds(r.ids);
  };
  const renameGroup = (groupId: string, name: string) => history.set((list) => renameGroupIn(list, groupId, name), { coalesce: `rename-group:${groupId}` });

  const selectGroupOf = (id: string) => { const item = items.find((i) => i.id === id); if (item) setSelectedIds(item.groupId ? items.filter((i) => i.groupId === item.groupId).map((i) => i.id) : [id]); };

  const applyTransforms = (updates: Transform[], coalesce: string) => history.set((list) => transformItems(list, updates), { coalesce });
  const rotateGroup = (updates: Transform[]) => applyTransforms(updates, "rotate-group");
  const rotateSelectionBy = (delta: number) => {
    const members = framed(selectedItems);
    const movable = members.filter((item) => !item.locked);
    if (movable.length) applyTransforms(rotateAbout(movable, delta, centerOf(boundsOf(members))), `rotate-by:${Date.now()}`);
  };

  // Alignment, distribution, box-select and group rotation all work on each item's drawn frame (wrapped text can
  // be taller than its box), so they agree with the outlines on screen. Only positions are written back.
  const framed = (list: DesignItem[]) => list.map((item) => (item.type === "text" ? { ...item, h: itemFrame(item, currentRecord, meta).h / PX_PER_IN } : item));
  const keepPositions = (original: DesignItem[], moved: DesignItem[]) =>
    original.map((item, i) => (moved[i].x === item.x && moved[i].y === item.y ? item : { ...item, x: moved[i].x, y: moved[i].y }));

  /**
   * Alignment and distribution work on units: a group is one box, every other object its own. A single unit
   * aligns to the template; several align to each other. Only positions change.
   */
  const alignUnits = (arrange: (boxes: DesignItem[], keys: string[]) => DesignItem[], boxesWithin: "selection" | "template") => {
    history.set((list) => {
      const framedList = framed(list);
      const units = unitsOf(framedList, selectedIds);
      if (!units.length) return list;
      const boxes: DesignItem[] = units.map((u) => { const b = boundsOf(u.members); return { id: u.key, type: "rect", x: b.x, y: b.y, w: b.w, h: b.h, locked: u.members.every((m) => m.locked) } as DesignItem; });
      void boxesWithin;
      const moved = arrange(boxes, units.map((u) => u.key));
      const shift = new Map(units.map((u, i) => [u.key, { dx: moved[i].x - boxes[i].x, dy: moved[i].y - boxes[i].y }]));
      return list.map((item) => { const d = shift.get(item.groupId ?? item.id); return d && !item.locked && (d.dx || d.dy) ? { ...item, x: Number((item.x + d.dx).toFixed(3)), y: Number((item.y + d.dy).toFixed(3)) } : item; });
    });
  };
  const align = (mode: AlignMode) => {
    const unitCount = unitsOf(items, selectedIds).length;
    const within = unitCount > 1 ? boundsOf(framed(selectedItems)) : { x: 0, y: 0, w: template.width, h: template.height };
    alignUnits((boxes, keys) => alignItems(boxes, keys, mode, within), "selection");
  };
  const distribute = (axis: "x" | "y") => alignUnits((boxes, keys) => distributeItems(boxes, keys, axis), "selection");

  const onMarquee = (box: { x: number; y: number; w: number; h: number }, additive: boolean) => {
    const hits = framed(items)
      .filter((item) => item.visible !== false)
      .filter((item) => { const b = aabb(item); return b.x < box.x + box.w && b.x + b.w > box.x && b.y < box.y + box.h && b.y + b.h > box.y; })
      .map((item) => item.id);
    const withGroups = expandToGroups(items, hits);
    setSelectedIds((current) => (additive ? [...new Set([...current, ...withGroups])] : withGroups));
  };


  const arrange = (mode: ArrangeMode) => history.set((list) => reorderSelection(list, selectedIds, mode));
  /** Layers panel: drag an object (or its whole group) onto a repeater to add it to what the repeater repeats. */
  const moveIntoRepeater = (id: string, asGroup: boolean, repeaterId: string) => {
    const one = items.find((i) => i.id === id);
    const ids = one?.groupId && asGroup ? items.filter((i) => i.groupId === one.groupId).map((i) => i.id) : [id];
    history.set((list) => addToRepeater(list, repeaterId, ids));
    setSelectedIds([repeaterId]);
  };
  /** Layers panel: drag one repeated object out, next to another layer. */
  const moveOutOfRepeater = (repeaterId: string, childId: string, targetId: string, above: boolean) => {
    const newId = uid();
    history.set((list) => takeOutOfRepeater(list, repeaterId, childId, targetId, above, newId));
    setSelectedIds([newId]);
  };
  const reorderLayer = (id: string, targetId: string, above: boolean, asGroup: boolean) => history.set((list) => moveLayerTo(list, id, targetId, above, asGroup));


  return {
    deleteSelected, copySelected, cutSelected, pasteItems, duplicateSelected,
    wholeGroup, canGroup, canUngroup, groupSelected, ungroupSelected, repeatSelected, releaseSelected, copiesToLayersSelected, renameGroup, selectGroupOf,
    rotateSelectionBy, align, distribute, onMarquee, arrange, reorderLayer, moveIntoRepeater, moveOutOfRepeater,
    framed, applyTransforms, rotateGroup, clipboard,
  };
}
