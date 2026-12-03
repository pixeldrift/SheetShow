import type { DesignItem, InstanceOverride, ItemPatch, RecordRow, Variant, VariantRule } from "../types";

/** Which template a record uses. Rules are checked in order; nothing matching means the first template. */
export function pickVariant(rules: VariantRule[], variants: Variant[], record: RecordRow, index: number, slot: number, basis: "record" | "slot"): string {
  const position = (basis === "slot" ? slot : index) + 1; // 1-based, like CSS :nth-child
  for (const rule of rules) {
    if (!variants.some((v) => v.id === rule.variantId)) continue;
    if (rule.kind === "nth") {
      const every = Math.max(1, Math.round(rule.every));
      if (position >= rule.start && (position - rule.start) % every === 0) return rule.variantId;
    } else if ((record[rule.field] ?? "").trim().toLowerCase() === rule.equals.trim().toLowerCase()) return rule.variantId;
  }
  return variants[0]?.id ?? "a";
}

export const nthLabel = (every: number, start: number) =>
  every === 2 && start === 1 ? "odd records" : every === 2 && start === 2 ? "even records" : every === 1 ? "every record" : `every ${ordinal(every)} record starting at ${start}`;
const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][(n % 100 >= 11 && n % 100 <= 13) || n % 10 > 3 ? 0 : n % 10]}`;

export const hasEdits = (override?: InstanceOverride) => !!override && Object.keys(override.items).length > 0;

/** The template's items with one record's hand edits applied (unless they're switched off). */
export function applyOverride(items: DesignItem[], override?: InstanceOverride): DesignItem[] {
  if (!override || override.off || !hasEdits(override)) return items;
  return items.map((item) => {
    const patch = override.items[item.id];
    return patch ? applyPatch(item, patch) : item;
  });
}

export function applyPatch(item: DesignItem, patch: ItemPatch): DesignItem {
  const next: Record<string, unknown> = { ...item };
  for (const [key, value] of Object.entries(patch)) { if (value === null) delete next[key]; else next[key] = value; }
  return next as unknown as DesignItem;
}

/** Turns an inspector patch (where `undefined` clears a property) into one that survives JSON. */
export const toItemPatch = (patch: Partial<DesignItem>): ItemPatch =>
  Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, v === undefined ? null : v])) as ItemPatch;

/** Whether an object's content comes from the data, so a single record can carry its own version of it: linked or merge text, and data-driven pictures. */
export const isVariable = (item: DesignItem): boolean =>
  (item.type === "text" && (!!item.field || /\{\{/.test(item.text ?? ""))) || (item.type === "image" && !!item.imageSource);

// ── Per-record edits as changes to the overrides map (record id → that record's edits) ──

type Overrides = Record<string, InstanceOverride>;

/** Applies `change` to one record's edits. A result with no edited objects removes the record from the map. */
export function changeOverride(map: Overrides, recordId: string, change: (current: InstanceOverride) => InstanceOverride | null): Overrides {
  const next = change(map[recordId] ?? { items: {} });
  if (!next || !Object.keys(next.items).length) { const { [recordId]: _gone, ...rest } = map; return rest; }
  return { ...map, [recordId]: next };
}

/** One object's edit on one record's copy. Editing while "off" switches the edits back on. */
export const withItemPatch = (current: InstanceOverride, itemId: string, patch: ItemPatch): InstanceOverride =>
  ({ items: { ...current.items, [itemId]: { ...(current.items[itemId] ?? {}), ...patch } } });

/** Drops one object's edit, so that object follows the template again. */
export const withoutItemEdit = (current: InstanceOverride, itemId: string): InstanceOverride => {
  const { [itemId]: _gone, ...rest } = current.items;
  return { ...current, items: rest };
};

/** Shows the template version instead of the hand edits, or turns the edits back on. */
export const withOffToggled = (current: InstanceOverride): InstanceOverride => (current.off ? { items: current.items } : { ...current, off: true });

/**
 * What a template-editor change means for one record: the template editor works on a list of objects, and in override mode the
 * difference between before and after becomes per-object patches. Adding, deleting, grouping or reordering cannot be kept for a
 * single record, so they are reported as `structural` and not applied.
 */
export function diffToPatches(base: DesignItem[], next: DesignItem[]): { patches: { id: string; patch: ItemPatch }[]; structural: boolean } {
  const was = new Map(base.map((i) => [i.id, i]));
  let structural = next.length !== base.length || next.some((n, i) => n.id !== base[i].id);
  const patches: { id: string; patch: ItemPatch }[] = [];
  for (const n of next) {
    const b = was.get(n.id);
    if (!b || n === b) continue;
    const patch: ItemPatch = {};
    for (const k of new Set([...Object.keys(n), ...Object.keys(b)])) {
      const a = (n as unknown as Record<string, unknown>)[k], o = (b as unknown as Record<string, unknown>)[k];
      if (JSON.stringify(a) !== JSON.stringify(o)) (patch as Record<string, unknown>)[k] = a === undefined ? null : a;
    }
    if ("groupId" in patch || "groupName" in patch) { structural = true; continue; }
    if (Object.keys(patch).length) patches.push({ id: n.id, patch });
  }
  return { patches, structural };
}
