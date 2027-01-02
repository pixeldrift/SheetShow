import type { DesignItem, InstanceOverride, ItemPatch, RecordMeta, RecordRow, Template, Variant, VariantRule } from "../types";
import { fitTemplate } from "./flow";
import { applyConditions } from "./conditions";
import { ID } from "./records";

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

/** The template's items with one record's hand edits applied. */
export function applyOverride(items: DesignItem[], override?: InstanceOverride): DesignItem[] {
  if (!override || !hasEdits(override)) return items;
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

/** One object's edit on one record's copy. */
export const withItemPatch = (current: InstanceOverride, itemId: string, patch: ItemPatch): InstanceOverride =>
  ({ items: { ...current.items, [itemId]: { ...(current.items[itemId] ?? {}), ...patch } } });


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
    if ("groupId" in patch || "groupName" in patch || "inner" in patch) { structural = true; continue; }
    if (Object.keys(patch).length) patches.push({ id: n.id, patch });
  }
  return { patches, structural };
}

/** The records that have an override, in the order of the override map, as ids with display labels. Records that are no longer in the data are left out. */
export function overriddenRecords(overrides: Record<string, InstanceOverride>, records: RecordRow[], labelOf: (record: RecordRow) => string): { recordId: string; label: string }[] {
  return Object.entries(overrides).filter(([, o]) => hasEdits(o)).flatMap(([recordId]) => {
    const record = records.find((r) => r[ID] === recordId);
    return record ? [{ recordId, label: labelOf(record) }] : [];
  });
}

/** The objects an override changes, limited to ones the template still has. */
export const overriddenObjectIds = (override: InstanceOverride | undefined, items: DesignItem[]): string[] =>
  Object.keys(override?.items ?? {}).filter((id) => items.some((item) => item.id === id));

/**
 * The picture box a dropped file belongs to on one record's copy: the one dropped on, or the only visible picture there is.
 * `null` when it is ambiguous or there is none.
 */
export function pictureTargetIn(list: DesignItem[], itemId: string | null): DesignItem | null {
  const hit = list.find((item) => item.id === itemId && item.type === "image");
  if (hit) return hit;
  const pictures = list.filter((item) => item.type === "image" && item.visible !== false);
  return pictures.length === 1 ? pictures[0] : null;
}

/** What one record renders from. */
export type InstanceSource = {
  /** Every template's objects, by template id. */
  items: Record<string, DesignItem[]>;
  variants: Variant[];
  rules: VariantRule[];
  overrides: Record<string, InstanceOverride>;
  /** Whether "every Nth" rules count records or card positions on the sheet. */
  basis?: "record" | "slot";
  /** The template's size and how it grows, and how big an object really is for a record: together they stack rows and size each card. */
  template?: Pick<Template, "width" | "height" | "grow">;
  extent?: (item: DesignItem, record: RecordRow, meta: RecordMeta) => { w: number; h: number };
};

/**
 * The objects one record renders: its template (chosen by the template rules, or `variantOverride` when a card names one), then the
 * conditional rules for this record, then this record's own override, which wins.
 */
export function resolveInstance(source: InstanceSource, record: RecordRow, index: number, slot: number, meta: RecordMeta, variantOverride?: string): { variantId: string; items: DesignItem[]; override?: InstanceOverride; /** This record's card size when the template grows with its content. */ size?: { w: number; h: number } } {
  const { items, variants, rules, overrides, basis = "record" } = source;
  const variantId = variantOverride && variants.some((v) => v.id === variantOverride) ? variantOverride : pickVariant(rules, variants, record, index, slot, basis);
  const base = items[variantId] ?? items[variants[0]?.id] ?? [];
  const override = overrides[record[ID]];
  const edited = applyOverride(applyConditions(base, record, meta), override);
  const { template, extent } = source;
  if (template && extent && (template.grow || edited.some((i) => i.stack))) {
    const fit = fitTemplate(edited, template, { record, meta, extent: (item) => extent(item, record, meta) }, base);
    return { variantId, items: fit.items, override, size: { w: fit.width, h: fit.height } };
  }
  return { variantId, items: edited, override };
}
