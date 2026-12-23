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

/** What is being edited from the inside: a repeater's objects, or a group's. `others` is everything that was on the page when it began. */
type Session =
  | { kind: "repeater"; base: DesignItem; others: Set<string> }
  | { kind: "group"; groupId: string; name?: string; others: Set<string> };
const r4 = (n: number) => Math.round(n * 10000) / 10000;

/** A repeater from objects on the page: they are measured from their own top-left corner, and the repeater is placed so its first copy sits exactly where they are. */
export function packRepeater(base: DesignItem, kids: DesignItem[]): DesignItem {
  const minX = Math.min(...kids.map((k) => k.x)), minY = Math.min(...kids.map((k) => k.y));
  const source = kids.map((c) => ({ ...c, x: r4(c.x - minX), y: r4(c.y - minY), groupId: undefined, groupName: undefined, locked: undefined }));
  const spec = { ...base.repeater!, source };
  const o = firstCopyOrigin({ ...base, x: 0, y: 0, repeater: spec });
  return { ...base, x: r4(minX - o.x), y: r4(minY - o.y), repeater: spec };
}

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

  const enterGroup = (groupId: string, selectId?: string) => {
    const inside = items.filter((i) => i.groupId === groupId);
    if (!inside.length) return;
    setSession({ kind: "group", groupId, name: inside[0].groupName, others: new Set(items.filter((i) => i.groupId !== groupId).map((i) => i.id)) });
    setSelectedIds(selectId ? [selectId] : inside.map((i) => i.id));
  };

  const exit = () => {
    if (!session) return;
    const s = session;
    setSession(null);
    if (!members.length) return;
    const ids = new Set(members.map((m) => m.id));
    if (s.kind === "group") {
      // Anything added while inside joins the group.
      history.set((list) => list.map((i) => (ids.has(i.id) && i.groupId !== s.groupId ? { ...i, groupId: s.groupId, groupName: s.name } : i)));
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
    ghost, enterRepeater, enterGroup, exit,
  };
}
