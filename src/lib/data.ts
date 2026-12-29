import stockData from "../data/avery-stock.json";
import type { DesignItem, LabelPreset, RecordMeta, RecordRow } from "../types";
import { mergeMapped, mergeText, specialValues } from "./merge";
import { DESIGN } from "./designColors";

export const PX_PER_IN = 96;
export const uid = () => Math.random().toString(36).slice(2, 9);
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const round = (n: number, places = 3) => Number(n.toFixed(places));

export const starterRecords: RecordRow[] = [
  { first: "Maya", last: "Chen", title: "Operations Lead", company: "Harbor Coffee Co.", email: "maya.chen@harborcoffee.example" },
  { first: "Daniel", last: "Okafor", title: "Head Roaster", company: "Harbor Coffee Co.", email: "daniel.okafor@harborcoffee.example" },
  { first: "Priya", last: "Raman", title: "", company: "Northwind Studio", email: "priya.raman@northwind.example" },
  { first: "Tomás", last: "Herrera", title: "Creative Director", company: "Northwind Studio", email: "tomas.herrera@northwind.example" },
  { first: "Hannah", last: "Lindqvist", title: "Volunteer Coordinator", company: "Riverbend Library", email: "hannah.lindqvist@riverbend.example" },
  { first: "Samuel", last: "Adeyemi", title: "Branch Manager", company: "Riverbend Library", email: "samuel.adeyemi@riverbend.example" },
  { first: "Grace", last: "Whitfield", title: "", company: "Riverbend Library", email: "grace.whitfield@riverbend.example" },
  { first: "Kenji", last: "Watanabe", title: "Event Planner", company: "Cedar & Pine Events", email: "kenji.watanabe@cedarpine.example" },
  { first: "Amara", last: "Nwosu", title: "Owner", company: "Cedar & Pine Events", email: "amara.nwosu@cedarpine.example" },
  { first: "Lucas", last: "Moreau", title: "Sound Engineer", company: "Cedar & Pine Events", email: "lucas.moreau@cedarpine.example" },
  { first: "Fatima", last: "Al-Sayed", title: "Program Director", company: "Bright Futures Club", email: "fatima.alsayed@brightfutures.example" },
  { first: "Owen", last: "Fitzgerald", title: "Treasurer", company: "Bright Futures Club", email: "owen.fitzgerald@brightfutures.example" },
  { first: "Sofia", last: "Marchetti", title: "", company: "Bright Futures Club", email: "sofia.marchetti@brightfutures.example" },
  { first: "Noah", last: "Kowalski", title: "Lead Carpenter", company: "Kowalski & Daughters", email: "noah.kowalski@kowalski.example" },
  { first: "Elena", last: "Petrova", title: "Office Manager", company: "Kowalski & Daughters", email: "elena.petrova@kowalski.example" },
  { first: "James", last: "Oyelaran", title: "Photographer", company: "Studio Oyelaran", email: "james.oyelaran@oyelaran.example" },
  { first: "Mei", last: "Tanaka", title: "Designer", company: "Studio Oyelaran", email: "mei.tanaka@oyelaran.example" },
  { first: "Ravi", last: "Subramanian", title: "Chief Baker", company: "Golden Crumb Bakery", email: "ravi.subramanian@goldencrumb.example" },
  { first: "Chloe", last: "Bennett", title: "", company: "Golden Crumb Bakery", email: "chloe.bennett@goldencrumb.example" },
  { first: "Isaac", last: "Mendoza", title: "Delivery Driver", company: "Golden Crumb Bakery", email: "isaac.mendoza@goldencrumb.example" },
];

/** The sample design: a business card for each person (the color runs to the card's edges, so it works with bleed), with a name made of two fields. */
export const starterItems: DesignItem[] = [
  { id: "shape-1", type: "rect", x: 0, y: 0, w: 3.5, h: 2, fill: DESIGN.sample.paper, stroke: "none", visible: true },
  { id: "shape-2", type: "rect", x: 0, y: 0, w: 0.14, h: 2, fill: DESIGN.sample.bar, stroke: "none", visible: true },
  { id: "text-1", type: "text", x: 0.42, y: 0.5, w: 2.75, h: 0.28, text: "Company", field: "company", fontSize: 8, color: DESIGN.sample.company, weight: 700, caps: true, letterSpacing: 60, visible: true },
  { id: "text-2", type: "text", x: 0.42, y: 0.86, w: 2.75, h: 0.4, text: "{{first}} {{last}}", fontSize: 22, color: DESIGN.sample.name, weight: 700, visible: true },
  { id: "text-3", type: "text", x: 0.42, y: 1.23, w: 2.75, h: 0.22, text: "Title", field: "title", fontSize: 10, color: DESIGN.sample.title, visible: true },
  { id: "text-4", type: "text", x: 0.42, y: 1.55, w: 0.6, h: 0.18, text: "EMAIL ", fontSize: 7, color: DESIGN.sample.label, weight: 700, visible: true },
  { id: "text-5", type: "text", x: 0.9, y: 1.55, w: 2.3, h: 0.18, text: "Email", field: "email", fontSize: 8, color: DESIGN.sample.email, visible: true },
];

/** True when the records are only the built-in sample (or the older bird sample), or nothing has been typed yet: there is nothing of the person's own to protect. */
export function isPlaceholderData(rows: RecordRow[]): boolean {
  if (!rows.length) return true;
  const cells = (r: RecordRow) => Object.entries(r).filter(([k]) => !k.startsWith("__")).map(([, v]) => String(v ?? ""));
  if (rows.every((r) => cells(r).every((v) => !v.trim()))) return true;
  const key = (list: RecordRow[]) => list.map((r) => cells(r).join("|")).join("\n");
  if (key(rows) === key(starterRecords)) return true;
  return rows[0]?.name === "Pip" && rows[0]?.band === "GC-1048"; // the old bird sample
}
/** True while the design is still the built-in sample card. */
export const isPlaceholderDesign = (items: DesignItem[]) => items.length === 0 || JSON.stringify(items) === JSON.stringify(starterItems);

type StockRow = { code: string; category: string; name: string; perSheet: number; shape: string; pageWidth: number; pageHeight: number; columns: number; rows: number; width: number; height: number; marginX: number; marginY: number; pitchX: number; pitchY: number; cornerRadius?: number; alsoSoldAs: string[] };
const r4 = (n: number) => Math.round(n * 10000) / 10000;

/**
 * Label sheets measured from Avery's own published template PDFs (see scripts/avery/build_stock.py and src/data/avery-stock.json).
 * Products with identical geometry are one entry; their other numbers are its aliases ("also sold as").
 */
function buildStock(rows: StockRow[]): LabelPreset[] {
  const groups = new Map<string, LabelPreset>();
  for (const t of rows) {
    if (t.pageWidth < 8.5 || t.pageHeight < 8.5 || t.code === "5361") continue; // continuous or odd-sized pages are not letter sheets
    const key = [t.pageWidth, t.pageHeight, t.columns, t.rows, t.width, t.height, t.marginX, t.marginY, t.pitchX, t.pitchY, t.shape].join("|");
    const found = groups.get(key);
    const also = [t.code, ...t.alsoSoldAs];
    if (found) { found.aliases = [...new Set([...(found.aliases ?? []), ...also])].filter((c) => c !== found.code); continue; }
    groups.set(key, {
      code: t.code, name: `${t.name} · ${t.columns * t.rows} per sheet`, width: t.width, height: t.height, columns: t.columns, rows: t.rows,
      gapX: r4(Math.max(0, t.pitchX - t.width)), gapY: r4(Math.max(0, t.pitchY - t.height)), marginX: t.marginX, marginY: t.marginY,
      pageWidth: t.pageWidth, pageHeight: t.pageHeight, shape: t.shape === "round" ? "round" : "rect", cornerRadius: t.cornerRadius, category: t.category,
      aliases: also.filter((c) => c !== t.code),
    });
  }
  return [...groups.values()];
}

export const averyPresets: LabelPreset[] = buildStock(stockData.templates as StockRow[]);

/** Automatic fields that are computed rather than read from the data source. */
export const specialFields = [
  { key: "__record_number", label: "Record number" },
  { key: "__page_number", label: "Page number" },
  { key: "__record_count", label: "Record count" },
  { key: "__page_count", label: "Page count" },
] as const;

/** Automatic fields that only conditions can use (they are yes or no, so they make no sense as text). */
export const conditionOnlyFields = [
  { key: "__first_record", label: "Is the first record" },
  { key: "__last_record", label: "Is the last record" },
] as const;

export const prettyField = (field: string) => field.replaceAll("_", " ");
export const fieldDisplayName = (field: string) =>
  [...specialFields, ...conditionOnlyFields].find((entry) => entry.key === field)?.label ?? prettyField(field);

function rawValueFor(item: DesignItem, record: RecordRow, meta: RecordMeta): string {
  if (!item.field) return mergeText(item.text ?? "", record, specialValues(meta));
  switch (item.field) {
    case "__record_number": return String(meta.recordNumber);
    case "__page_number": return String(meta.pageNumber);
    case "__record_count": return String(meta.recordCount);
    case "__page_count": return String(meta.pageCount);
    default: return record[item.field] ?? "—";
  }
}

/**
 * What a text object shows, and (for text with character styles) where each character came from in the typed text.
 * Linked fields and unstyled text have no map.
 */
export function valueWithMap(item: DesignItem, record: RecordRow, meta: RecordMeta): { text: string; src: number[] | null } {
  if (item.field || !item.runs?.length) return { text: valueFor(item, record, meta), src: null };
  const merged = mergeMapped(item.text ?? "", record, specialValues(meta));
  return { text: merged.text, src: merged.src }; // capitals are applied while laying out, because a stretch can have its own setting
}

/** What a text object shows for a record: its field or merge text, in capitals when All caps is on. */
export function valueFor(item: DesignItem, record: RecordRow, meta: RecordMeta): string {
  const value = rawValueFor(item, record, meta);
  return item.caps ? value.toUpperCase() : value;
}
