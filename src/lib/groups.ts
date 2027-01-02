import type { DesignItem } from "../types";
import { uid } from "./data";

/**
 * Groups can hold groups. An object's `groupId` and `groupName` are its outermost group (the one that moves, rotates and selects as a unit),
 * and `inner` lists the groups inside it, outer to inner. A group always has at least two members.
 */
export type GroupRef = { id: string; name?: string };
export const pathOf = (i: DesignItem): GroupRef[] => (i.groupId ? [{ id: i.groupId, name: i.groupName }, ...(i.inner ?? [])] : []);
export function withPath(i: DesignItem, path: GroupRef[]): DesignItem {
  const { groupId: _g, groupName: _n, inner: _i, ...rest } = i;
  if (!path.length) return rest;
  return { ...rest, groupId: path[0].id, ...(path[0].name !== undefined ? { groupName: path[0].name } : null), ...(path.length > 1 ? { inner: path.slice(1) } : null) };
}
/** The innermost group an object is in. Objects reorder among the others in the same innermost group. */
export const leafOf = (i: DesignItem): string | undefined => { const p = pathOf(i); return p.length ? p[p.length - 1].id : undefined; };
/** Every object that is in the group at any depth. */
export const membersAt = (list: DesignItem[], groupId: string): DesignItem[] => list.filter((i) => pathOf(i).some((g) => g.id === groupId));
/** The groups directly inside `groupId` (or at the top when undefined) that `item` belongs to: the next step down its path. */
export const childGroupOf = (item: DesignItem, parentId?: string): GroupRef | undefined => {
  const p = pathOf(item);
  if (!parentId) return p[0];
  const at = p.findIndex((g) => g.id === parentId);
  return at < 0 ? undefined : p[at + 1];
};

/** Items that belong to the same group as `item` (just the item itself when it isn't grouped). */
export const membersOf = (list: DesignItem[], item: DesignItem): DesignItem[] =>
  item.groupId ? list.filter((i) => i.groupId === item.groupId) : [item];

/** Adds every member of any group that one of the ids belongs to. */
export function expandToGroups(list: DesignItem[], ids: string[]): string[] {
  const groups = new Set(list.filter((i) => ids.includes(i.id) && i.groupId).map((i) => i.groupId));
  return list.filter((i) => ids.includes(i.id) || (i.groupId && groups.has(i.groupId))).map((i) => i.id);
}

/** A group needs two members; a lone leftover quietly becomes an ordinary object again (or just drops out of the group around it). */
export function dissolveSingletons(list: DesignItem[]): DesignItem[] {
  const counts = new Map<string, number>();
  for (const i of list) for (const g of pathOf(i)) counts.set(g.id, (counts.get(g.id) ?? 0) + 1);
  return list.map((i) => {
    const path = pathOf(i);
    if (path.every((g) => (counts.get(g.id) ?? 0) > 1)) return i;
    return withPath(i, path.filter((g) => (counts.get(g.id) ?? 0) > 1));
  });
}

/**
 * Puts the chosen items in a new group. The members are gathered into one block in the stacking order (at the
 * position of the topmost one) so the group stays together in the layers list. Groups that lose members and
 * end up with one are dissolved.
 */
export function groupItems(list: DesignItem[], ids: string[], name: string): DesignItem[] {
  const chosen = list.filter((i) => ids.includes(i.id));
  if (chosen.length < 2) return list;
  // The new group goes just inside the deepest group all the chosen objects already share.
  const paths = chosen.map(pathOf);
  let k = 0;
  while (paths.every((p) => p[k] && p[k].id === paths[0][k]?.id)) k++;
  if (k > 0 && membersAt(list, paths[0][k - 1].id).length === chosen.length) return list; // that is already exactly this group
  const ref: GroupRef = { id: uid(), name };
  const top = Math.max(...chosen.map((i) => list.indexOf(i)));
  const before = list.slice(0, top).filter((i) => !ids.includes(i.id));
  const after = list.slice(top + 1).filter((i) => !ids.includes(i.id));
  const block = chosen.map((i) => { const p = pathOf(i); return withPath(i, [...p.slice(0, k), ref, ...p.slice(k)]); });
  return dissolveSingletons([...before, ...block, ...after]);
}

/**
 * Ungroups the selection: the outermost group that the selection covers completely goes away, and the groups inside it stay.
 * A selection that covers no group completely (a few objects picked inside one) leaves their innermost group.
 */
export function ungroupItems(list: DesignItem[], ids: string[]): DesignItem[] {
  const chosen = new Set(ids);
  const gone = new Set<string>();
  for (const item of list) {
    if (!chosen.has(item.id)) continue;
    const path = pathOf(item);
    if (!path.length) continue;
    const whole = path.find((g) => membersAt(list, g.id).every((m) => chosen.has(m.id)));
    gone.add((whole ?? path[path.length - 1]).id);
  }
  if (!gone.size) return list;
  return dissolveSingletons(list.map((i) => (pathOf(i).some((g) => gone.has(g.id)) ? withPath(i, pathOf(i).filter((g) => !gone.has(g.id))) : i)));
}

export const renameGroup = (list: DesignItem[], groupId: string, name: string) => list.map((i) => (pathOf(i).some((g) => g.id === groupId) ? withPath(i, pathOf(i).map((g) => (g.id === groupId ? { ...g, name } : g))) : i));

/** Next free "Group n" name. */
export const nextGroupName = (list: DesignItem[]) => {
  const used = new Set(list.flatMap((i) => pathOf(i).map((g) => g.name)));
  for (let n = 1; ; n++) if (!used.has(`Group ${n}`)) return `Group ${n}`;
};

/** Copies with fresh ids; each copied group becomes a new, independent group. */
export function cloneItems(list: DesignItem[], dx: number, dy: number): DesignItem[] {
  const remap = new Map<string, string>();
  const fresh = (id: string) => { if (!remap.has(id)) remap.set(id, uid()); return remap.get(id)!; };
  return list.map((i) => withPath({ ...i, id: uid(), x: i.x + dx, y: i.y + dy }, pathOf(i).map((g) => ({ ...g, id: fresh(g.id) }))));
}

/** The stacking order as blocks: a group is one block, every other object its own. */
function blocks(list: DesignItem[]): DesignItem[][] {
  const out: DesignItem[][] = [];
  for (const item of list) {
    const last = out[out.length - 1];
    if (item.groupId && last && last[0].groupId === item.groupId) last.push(item);
    else out.push([item]);
  }
  return out;
}

/** Moves an object (or, when `asGroup`, its whole group) one step up (+1) or down (−1) in the stacking order. */
export function moveLayer(list: DesignItem[], id: string, direction: -1 | 1, asGroup: boolean): DesignItem[] {
  const item = list.find((i) => i.id === id);
  if (!item) return list;
  if (item.groupId && !asGroup) {
    // Inside a group an object only reorders among its siblings.
    const index = list.indexOf(item), target = index + direction;
    if (target < 0 || target >= list.length || leafOf(list[target]) !== leafOf(item)) return list;
    const next = [...list];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  }
  const all = blocks(list);
  const at = all.findIndex((b) => b.some((i) => i.id === id));
  const to = at + direction;
  if (at < 0 || to < 0 || to >= all.length) return list;
  [all[at], all[to]] = [all[to], all[at]];
  return all.flat();
}

export type Unit = { key: string; members: DesignItem[] };
/** The selection as units: each group is one unit, every other object its own. Alignment treats a unit as a single box. */
export function unitsOf(list: DesignItem[], ids: string[]): Unit[] {
  const map = new Map<string, DesignItem[]>();
  for (const item of list) if (ids.includes(item.id)) { const key = item.groupId ?? item.id; map.set(key, [...(map.get(key) ?? []), item]); }
  return [...map].map(([key, members]) => ({ key, members }));
}

/**
 * Drag-and-drop reorder: puts `id` just above (or below) `targetId` in the stacking order.
 * Grouped objects reorder only among their own group's members unless the whole group (`asGroup`) is moved.
 */
export function moveLayerTo(list: DesignItem[], id: string, targetId: string, above: boolean, asGroup: boolean): DesignItem[] {
  const item = list.find((i) => i.id === id), target = list.find((i) => i.id === targetId);
  if (!item || !target || id === targetId) return list;
  if (item.groupId && !asGroup) {
    if (leafOf(target) !== leafOf(item)) return list;
    const rest = list.filter((i) => i.id !== id);
    const at = rest.findIndex((i) => i.id === targetId);
    rest.splice(above ? at + 1 : at, 0, item);
    return rest;
  }
  const all = blocks(list);
  const from = all.findIndex((b) => b.some((i) => i.id === id));
  const [moving] = all.splice(from, 1);
  const to = all.findIndex((b) => b.some((i) => i.id === targetId));
  if (from < 0 || to < 0) return list;
  all.splice(above ? to + 1 : to, 0, moving);
  return all.flat();
}

export type ArrangeMode = "front" | "back" | "up" | "down";
/** Stacking order for a selection: to the very front/back, or one step up/down (groups move as one block). */
export function reorderSelection(list: DesignItem[], ids: string[], mode: ArrangeMode): DesignItem[] {
  const all = blocks(list);
  const picked = all.map((b) => b.some((i) => ids.includes(i.id)));
  if (!picked.some(Boolean)) return list;
  if (mode === "front" || mode === "back") {
    const chosen = all.filter((_, i) => picked[i]), rest = all.filter((_, i) => !picked[i]);
    return (mode === "front" ? [...rest, ...chosen] : [...chosen, ...rest]).flat();
  }
  const order = all.map((_, i) => i), flags = [...picked];
  if (mode === "up") for (let i = all.length - 2; i >= 0; i--) { if (flags[i] && !flags[i + 1]) { [order[i], order[i + 1]] = [order[i + 1], order[i]]; [flags[i], flags[i + 1]] = [flags[i + 1], flags[i]]; } }
  else for (let i = 1; i < all.length; i++) { if (flags[i] && !flags[i - 1]) { [order[i], order[i - 1]] = [order[i - 1], order[i]]; [flags[i], flags[i - 1]] = [flags[i - 1], flags[i]]; } }
  return order.map((i) => all[i]).flat();
}
