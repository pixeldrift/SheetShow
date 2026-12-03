import type { DesignItem } from "../types";

/** Merges several objects into one to show in the properties: values they share stay, values that differ are blanked and listed as mixed. */
export function mergeItems(items: DesignItem[]): { item: DesignItem; mixed: Set<string> } {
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

/** Normalizes an angle to (-180, 180]. */
export const normalizeAngle = (deg: number) => { const r = ((deg + 180) % 360 + 360) % 360 - 180; return r === -180 ? 180 : r; };
