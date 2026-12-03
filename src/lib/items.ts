import type { DesignItem } from "../types";

/** Changes to a template's list of objects, as pure functions: each returns a new list and leaves untouched objects as they were. */

export const patchItem = (list: DesignItem[], id: string, patch: Partial<DesignItem>): DesignItem[] =>
  list.map((item) => (item.id === id ? { ...item, ...patch } : item));

export const patchItems = (list: DesignItem[], ids: string[], patch: Partial<DesignItem>): DesignItem[] => {
  const wanted = new Set(ids);
  return list.map((item) => (wanted.has(item.id) ? { ...item, ...patch } : item));
};

export const removeItems = (list: DesignItem[], ids: string[]): DesignItem[] => {
  const gone = new Set(ids);
  return list.filter((item) => !gone.has(item.id));
};

/** New positions for some objects. */
export const moveItems = (list: DesignItem[], updates: { id: string; x: number; y: number }[]): DesignItem[] => {
  const byId = new Map(updates.map((u) => [u.id, u]));
  return list.map((item) => { const u = byId.get(item.id); return u ? { ...item, x: u.x, y: u.y } : item; });
};

/** New boxes for some objects (a group scaled together), with the text size where it changed. */
export const scaleItems = (list: DesignItem[], updates: { id: string; x: number; y: number; w: number; h: number; fontSize?: number }[]): DesignItem[] => {
  const byId = new Map(updates.map((u) => [u.id, u]));
  return list.map((item) => { const u = byId.get(item.id); return u ? { ...item, x: u.x, y: u.y, w: u.w, h: u.h, ...(u.fontSize !== undefined ? { fontSize: u.fontSize } : {}) } : item; });
};

/** Whatever each update carries (position, size, rotation…) replaces that object's values. */
export const transformItems = <T extends { id: string }>(list: DesignItem[], updates: T[]): DesignItem[] => {
  const byId = new Map(updates.map((u) => [u.id, u]));
  return list.map((item) => { const u = byId.get(item.id); return u ? { ...item, ...u } : item; });
};
