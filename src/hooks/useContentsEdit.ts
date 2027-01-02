import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import type { DesignItem } from "../types";
import { uid } from "../lib/data";
import { packRepeater, firstCopyOrigin } from "../lib/repeater";
import { childGroupOf, membersAt, pathOf, withPath, type GroupRef } from "../lib/groups";
export { packRepeater };

type Options = {
  history: { set: (update: (list: DesignItem[]) => DesignItem[], opts?: { coalesce?: string }) => void };
  items: DesignItem[];
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  /** Editing ends when the person leaves the template view. */
  active: boolean;
};

/** What is being edited from the inside: a repeater's objects, or a group's. `others` is everything that was on the page when it began. */
type Session =
  | { kind: "repeater"; base: DesignItem; others: Set<string> }
  | { kind: "group"; groupId: string; prefix: GroupRef[]; others: Set<string> };
const r4 = (n: number) => Math.round(n * 10000) / 10000;

/**
 * "Dive inside" a repeater or a group. The objects are ordinary objects you can move, resize, style and add to, everything else on the page
 * is faded and out of reach, and a faded copy of the repeater, drawn from the objects as they are now, shows the other copies following along.
 * Done (or a double-click outside) packs the repeater back up, or lets the group go on as before.
 */
export function useContentsEdit({ history, items, setSelectedIds, active }: Options) {
  const [session, setSession] = useState<Session | null>(null);
  const members = useMemo(() => (session ? items.filter((i) => !session.others.has(i.id)) : []), [session, items]);

  const enterRepeater = (id: string, childId?: string) => {
    const item = items.find((i) => i.id === id);
    const source = item?.repeater?.source;
    if (!item || !source?.length) return;
    const origin = firstCopyOrigin(item);
    const renamed = new Map(source.map((s) => [s.id, uid()]));
    const children = source.map((s) => ({ ...s, id: renamed.get(s.id)!, x: r4(s.x + origin.x), y: r4(s.y + origin.y) }));
    history.set((list) => { const at = list.findIndex((i) => i.id === id); return at < 0 ? list : [...list.slice(0, at), ...children, ...list.slice(at + 1)]; });
    setSession({ kind: "repeater", base: item, others: new Set(items.filter((i) => i.id !== id).map((i) => i.id)) });
    setSelectedIds(childId && renamed.has(childId) ? [renamed.get(childId)!] : children.map((c) => c.id));
  };

  /** Objects added while inside a group join it, at the same depth as the group being edited. */
  const joinAdded = (s: Extract<Session, { kind: "group" }>) => {
    const ids = new Set(members.map((m) => m.id));
    history.set((list) => list.map((i) => (ids.has(i.id) && !pathOf(i).some((g) => g.id === s.groupId) ? withPath(i, s.prefix) : i)));
  };

  /** Step inside a group at any depth. Picking then works one level down: an object inside an inner group selects that inner group. */
  const enterGroup = (groupId: string, selectId?: string) => {
    const inside = membersAt(items, groupId);
    if (!inside.length) return;
    if (session?.kind === "group") joinAdded(session);
    const path = pathOf(inside[0]);
    const prefix = path.slice(0, path.findIndex((g) => g.id === groupId) + 1);
    const inGroup = new Set(inside.map((i) => i.id));
    setSession({ kind: "group", groupId, prefix, others: new Set(items.filter((i) => !inGroup.has(i.id)).map((i) => i.id)) });
    const picked = selectId ? items.find((i) => i.id === selectId) : undefined;
    const below = picked ? childGroupOf(picked, groupId) : undefined;
    setSelectedIds(picked ? (below ? membersAt(items, below.id).map((m) => m.id) : [picked.id]) : inside.map((i) => i.id));
  };
  /** While inside a group: the objects that are picked together with `item` (its inner group, or just itself). */
  const unitOf = (item: DesignItem): string[] | null => {
    if (session?.kind !== "group") return null;
    const below = childGroupOf(item, session.groupId);
    return below ? membersAt(items, below.id).filter((m) => m.visible !== false).map((m) => m.id) : [item.id];
  };
  /** While inside a group: the inner group `item` sits in, which a double-click steps into. */
  const groupBelow = (item: DesignItem): string | undefined => (session?.kind === "group" ? childGroupOf(item, session.groupId)?.id : undefined);

  const exit = () => {
    if (!session) return;
    const s = session;
    setSession(null);
    if (!members.length) return;
    const ids = new Set(members.map((m) => m.id));
    if (s.kind === "group") {
      joinAdded(s); // anything added while inside joins the group
      setSelectedIds(members.map((m) => m.id));
      return;
    }
    const repacked = packRepeater(s.base, members);
    history.set((list) => { const at = list.findIndex((i) => ids.has(i.id)); const rest = list.filter((i) => !ids.has(i.id)); return at < 0 ? [...rest, repacked] : [...rest.slice(0, at), repacked, ...rest.slice(at)]; });
    setSelectedIds([s.base.id]);
  };

  // Leaving the template view ends the editing, and so does deleting everything inside.
  useEffect(() => { if (session && !active) exit(); }); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (session && !members.length) setSession(null); }, [session, members.length]);

  /** A faded copy of the whole repeater, drawn from the objects as they are now. */
  const ghost = useMemo<DesignItem | null>(() => (session?.kind === "repeater" && members.length ? { ...packRepeater(session.base, members), id: "__ghost" } : null), [session, members]);

  return {
    mode: session?.kind ?? null,
    /** The ids that can be touched while editing, or null when not editing. */
    memberIds: session ? new Set(members.map((m) => m.id)) : null,
    ghost, enterRepeater, enterGroup, exit, unitOf, groupBelow,
  };
}
