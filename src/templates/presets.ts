import type { ConditionalRule, DesignItem, Project, RecordRow, Sheet } from "../types";
import { fieldDisplayName } from "../lib/data";
import { starterRecords } from "../lib/data";

/** A starting point shown in the template gallery. Add your own by dropping a .json project into src/templates/. */
export type TemplatePreset = {
  id: string;
  name: string;
  description: string;
  /** What it's designed to print on, e.g. "Avery 8371 · 10 per sheet". */
  stock: string;
  project: Project;
};

export const text = (id: string, x: number, y: number, w: number, h: number, value: string, o: Partial<DesignItem> = {}): DesignItem =>
  ({ id, type: "text", x, y, w, h, text: value, fontSize: 10, color: "#26352f", weight: 500, visible: true, ...o });
export const field = (id: string, x: number, y: number, w: number, h: number, name: string, o: Partial<DesignItem> = {}): DesignItem =>
  text(id, x, y, w, h, fieldDisplayName(name), { field: name, ...o });
export const box = (id: string, x: number, y: number, w: number, h: number, fill: string, o: Partial<DesignItem> = {}): DesignItem =>
  ({ id, type: "rect", x, y, w, h, fill, stroke: "none", visible: true, ...o });

export const sheet = (o: Partial<Sheet>): Sheet => ({ pageWidth: 8.5, pageHeight: 11, columns: 1, rows: 1, gapX: 0, gapY: 0, marginX: 0.25, marginY: 0.25, repeatMode: "next", cropMarks: false, ...o });
export const rows = (header: string[], lines: string[][]): RecordRow[] => lines.map((line) => Object.fromEntries(header.map((h, i) => [h, line[i] ?? ""])));

/* ── Business card ─────────────────────────────────────────────────────────── */
const card: TemplatePreset = {
  id: "business-card",
  name: "Business card",
  description: "A clean card with an accent bar. Names shrink to fit on one line.",
  stock: "Avery 8371 · 10 per sheet",
  project: {
    version: 1, name: "Business cards", fileName: "sample-people.csv",
    records: rows(["name", "title", "company", "phone", "email"], [
      ["Amelia Okonkwo", "Head of Design", "Northwind Studio", "(503) 555-0142", "amelia@northwind.example"],
      ["Tomás Villanueva-Hernández", "Senior Engineer", "Northwind Studio", "(503) 555-0177", "tomas@northwind.example"],
      ["Priya Raman", "Operations Lead", "Northwind Studio", "(503) 555-0108", "priya@northwind.example"],
      ["Jonas Eriksen", "Account Director", "Northwind Studio", "(503) 555-0163", "jonas@northwind.example"],
    ]),
    template: { width: 3.5, height: 2, finish: "card" },
    sheet: sheet({ columns: 2, rows: 5, gapX: 0.25, marginX: 0.5, marginY: 0.5 }),
    fonts: [],
    items: [
      box("bar", 0, 0, 0.18, 2, "#2f5f8a"),
      field("name", 0.45, 0.42, 2.8, 0.45, "name", { fontSize: 20, weight: 700, color: "#1f2d3a", autoFit: "width", minFontSize: 11 }),
      field("title", 0.45, 0.92, 2.8, 0.25, "title", { fontSize: 10, color: "#5b6b7a" }),
      field("company", 0.45, 1.16, 2.8, 0.22, "company", { fontSize: 9, weight: 700, color: "#2f5f8a" }),
      text("phone", 0.45, 1.5, 2.8, 0.18, "{{phone}}", { fontSize: 8, color: "#3b4a57" }),
      text("email", 0.45, 1.68, 2.8, 0.18, "{{email}}", { fontSize: 8, color: "#3b4a57" }),
    ],
  },
};

/* ── Address label ─────────────────────────────────────────────────────────── */
const address: TemplatePreset = {
  id: "address-label",
  name: "Address label",
  description: "Three lines, with the city, state and ZIP merged into one line.",
  stock: "Avery 5160 · 30 per sheet",
  project: {
    version: 1, name: "Address labels", fileName: "sample-addresses.csv",
    records: rows(["name", "street", "city", "state", "zip"], [
      ["Amelia Okonkwo", "1420 NW Everett St, Apt 5", "Portland", "OR", "97209"],
      ["Tomás Villanueva", "88 Harbor View Rd", "Astoria", "OR", "97103"],
      ["Priya Raman", "2301 Elm Street", "Eugene", "OR", "97401"],
      ["Jonas Eriksen", "17 Birchwood Lane", "Bend", "OR", "97702"],
    ]),
    template: { width: 2.625, height: 1, finish: "sticker" },
    sheet: sheet({ columns: 3, rows: 10, gapX: 0.125, marginX: 0.1875, marginY: 0.5 }),
    fonts: [],
    items: [
      field("name", 0.14, 0.12, 2.35, 0.26, "name", { fontSize: 11, weight: 700, autoFit: "width", minFontSize: 8 }),
      field("street", 0.14, 0.4, 2.35, 0.22, "street", { fontSize: 10, autoFit: "width", minFontSize: 7 }),
      text("city", 0.14, 0.64, 2.35, 0.22, "{{city}}, {{state}} {{zip}}", { fontSize: 10 }),
    ],
  },
};

/* ── Conference badge (two templates by rule, plus a meal symbol shown by a condition) ── */
/** Show an object only for guests whose meal choice is vegetarian or vegan. */
const veggieOnly = (id: string): ConditionalRule[] => [
  { id: `${id}-show`, when: { match: "any", conditions: [{ id: `${id}-c`, field: "meal", op: "oneOf", value: "Vegetarian, Vegan" }] }, effects: { visible: true } },
  { id: `${id}-else`, when: null, effects: { visible: false } },
];
const badgeItems = (color: string): DesignItem[] => [
  box("band", 0, 0, 4, 0.72, color),
  text("event", 0.3, 0.2, 3.4, 0.35, "DESIGN SUMMIT 2026", { fontSize: 15, weight: 700, color: "#ffffff" }),
  box("photo-bg", 0.3, 0.98, 1.15, 1.15, "#e7ecef", { radius: 50 }),
  { id: "photo", type: "image", x: 0.3, y: 0.98, w: 1.15, h: 1.15, radius: 50, stroke: color, strokeWidth: 2.5, imageSource: { mode: "pattern", pattern: "{{name}}" }, visible: true },
  field("name", 1.65, 1.0, 2.15, 0.78, "name", { fontSize: 24, weight: 700, color: "#1f2d3a", autoFit: "shrink", minFontSize: 12 }),
  field("org", 1.65, 1.86, 1.6, 0.3, "org", { fontSize: 12, color: "#51606d", autoFit: "width", minFontSize: 8 }),
  box("veg", 3.35, 1.84, 0.4, 0.4, "#3f8f5a", { radius: 50, rules: veggieOnly("veg") }),
  text("veg-v", 3.35, 1.9, 0.4, 0.3, "V", { fontSize: 14, weight: 700, color: "#ffffff", align: "center", rules: veggieOnly("veg-v") }),
  box("foot", 0, 2.5, 4, 0.5, color),
  field("ticket", 0, 2.6, 4, 0.3, "ticket", { fontSize: 14, weight: 700, color: "#ffffff", align: "center" }),
];
const badge: TemplatePreset = {
  id: "conference-badge",
  name: "Conference badge",
  description: "Speakers get an orange badge by rule, and vegetarian or vegan guests get a green V by a condition. Add photos in the image library to fill the circle.",
  stock: "4 × 3 in badges · 6 per sheet",
  project: {
    version: 1, name: "Conference badges", fileName: "sample-attendees.csv",
    records: rows(["name", "org", "ticket", "meal"], [
      ["Dr. Amelia Okonkwo", "Northwind Studio", "SPEAKER", "Standard"],
      ["Tomás Villanueva-Hernández", "Fabrikam Robotics", "ATTENDEE", "Vegetarian"],
      ["Priya Raman", "Contoso Health", "ATTENDEE", "Vegan"],
      ["Jonas Eriksen", "Tailspin Aviation", "SPEAKER", "Vegetarian"],
      ["Wanjiru Kamau", "Adventure Works", "ATTENDEE", "Standard"],
      ["Sofia Marchetti-Delacroix", "Litware Foods International", "ATTENDEE", "Gluten-free"],
    ]),
    template: { width: 4, height: 3, finish: "badge" },
    sheet: sheet({ columns: 2, rows: 3, marginX: 0.25, marginY: 1 }),
    fonts: [],
    items: badgeItems("#2f5f8a"),
    variants: [
      { id: "a", name: "Attendee", items: badgeItems("#2f5f8a") },
      { id: "b", name: "Speaker", items: badgeItems("#d2692f") },
    ],
    rules: [{ id: "speakers", variantId: "b", kind: "field", field: "ticket", equals: "SPEAKER" }],
  },
};

/* ── Cage card ─────────────────────────────────────────────────────────────── */
const row = (id: string, y: number, label: string, name: string, extra: Partial<DesignItem> = {}): DesignItem[] => [
  text(`${id}-l`, 0.3, y + 0.06, 0.8, 0.2, label, { fontSize: 7, weight: 700, color: "#7d9a8a" }),
  field(id, 1.1, y, 2.6, 0.28, name, { fontSize: 12, color: "#1d3b2c", ...extra }),
];
const cage: TemplatePreset = {
  id: "cage-card",
  name: "Cage card",
  description: "Everything a keeper needs at a glance, using the bird sample data.",
  stock: "Avery 5164 · 6 per sheet",
  project: {
    version: 1, name: "Cage cards", fileName: "bird-records.csv",
    records: starterRecords.map((r) => ({ ...r })),
    template: { width: 4, height: 3.333, finish: "card" },
    sheet: sheet({ columns: 2, rows: 3, gapX: 0.1875, gapY: 0.167, marginX: 0.15625, marginY: 0.5 }),
    fonts: [],
    items: [
      box("frame", 0.05, 0.05, 3.9, 3.233, "#fffdf8", { stroke: "#2f6b4f", strokeWidth: 2, radius: 3 }),
      box("head", 0.05, 0.05, 3.9, 0.62, "#2f6b4f", { radius: 3 }),
      text("title", 0.3, 0.2, 2.2, 0.3, "CAGE CARD", { fontSize: 12, weight: 700, color: "#ffffff" }),
      field("num", 2.9, 0.2, 0.8, 0.3, "__record_number", { fontSize: 12, weight: 700, color: "#ffffff", align: "right" }),
      field("name", 0.3, 0.8, 3.4, 0.7, "name", { fontSize: 34, weight: 700, color: "#1d3b2c", autoFit: "width", minFontSize: 16 }),
      field("species", 0.3, 1.46, 3.4, 0.3, "species", { fontSize: 15, italic: true, color: "#4d6b5b", autoFit: "width", minFontSize: 9 }),
      ...row("band", 1.92, "BAND", "band"),
      ...row("location", 2.22, "LOCATION", "location", { autoFit: "width", minFontSize: 8 }),
      ...row("hatched", 2.52, "HATCHED", "hatch_date"),
      text("diet-l", 0.3, 2.88, 0.8, 0.2, "DIET", { fontSize: 7, weight: 700, color: "#7d9a8a" }),
      field("diet", 1.1, 2.82, 2.6, 0.36, "diet", { fontSize: 10, color: "#1d3b2c", overflow: "truncate" }),
    ],
  },
};

/* ── Price tags (two templates: regular / sale) ────────────────────────────── */
const priceItems = (sale: boolean): DesignItem[] => [
  // Left: what it is. Right: the price, the biggest thing on the tag.
  field("name", 0.12, 0.07, 1.3, 0.36, "name", { fontSize: 10, weight: 700, autoFit: "shrink", minFontSize: 7, color: "#1d2b36" }),
  field("details", 0.12, 0.44, 1.3, 0.14, "details", { fontSize: 7, color: "#5d6b76", overflow: "truncate" }),
  field("unit", 0.12, 0.62, 1.3, 0.11, "unit_price", { fontSize: 6.5, weight: 600, color: "#5d6b76" }),
  text("sku", 0.12, 0.735, 1.3, 0.1, "SKU {{sku}}", { fontSize: 6, color: "#8a96a0" }),
  // On sale, the regular price is small and gray, just above the red sale price.
  ...(sale
    ? [text("reg", 1.4, 0.2, 1.1, 0.13, "Reg ${{price}}", { fontSize: 8, color: "#8a96a0", align: "right" }), text("price", 1.2, 0.3, 1.3, 0.52, "${{sale_price}}", { fontSize: 28, weight: 800, color: "#c0392b", align: "right", autoFit: "width", minFontSize: 14 })]
    : [text("price", 1.2, 0.22, 1.3, 0.6, "${{price}}", { fontSize: 34, weight: 800, color: "#1d2b36", align: "right", autoFit: "width", minFontSize: 14 })]),
  // A skinny barcode along the bottom.
  { id: "bar", type: "code", x: 0.12, y: 0.885, w: 2.39, h: 0.085, code: { symbology: "code128", content: { kind: "text", value: "{{sku}}" }, showText: false, fg: "#1d2b36", bg: "#ffffff" }, visible: true },
  ...(sale ? [box("sale", 2.025, 0, 0.6, 0.18, "#c0392b"), text("sale-t", 2.025, 0.025, 0.6, 0.15, "SALE", { fontSize: 8, weight: 700, color: "#ffffff", align: "center" })] : []),
];
const price: TemplatePreset = {
  id: "price-tags",
  name: "Price tags",
  description: "A name with its details (size, color) underneath, the price per ounce (unit price) above the SKU, and a skinny barcode along the bottom. Items marked sale=yes show the regular price in small gray type beside a red sale price, with a SALE flag.",
  stock: "Avery 5160 · 30 per sheet",
  project: {
    version: 1, name: "Price tags", fileName: "sample-products.csv",
    records: rows(["name", "details", "unit_price", "sku", "price", "sale", "sale_price"], [
      ["Wildflower honey", "12 oz jar · Clover", "$0.71 / oz", "HN-1201", "8.50", "no", "7.50"],
      ["Strawberry jam", "8 oz jar · Small batch", "$0.62 / oz", "JM-0408", "6.25", "yes", "4.99"],
      ["Sourdough loaf", "Country white · 1 lb", "$0.44 / oz", "BK-0113", "7.00", "no", "6.00"],
      ["Cold-pressed apple cider", "Half gallon · Fall blend", "$0.12 / oz", "CD-0622", "9.75", "yes", "7.50"],
      ["Beeswax candle", "Color: Natural · Size: Large", "$12.00 / each", "CN-3310", "12.00", "no", "10.00"],
      ["Smoked sea salt", "3 oz tin · Applewood", "$1.83 / oz", "SS-0090", "5.50", "no", "4.75"],
    ]),
    template: { width: 2.625, height: 1, finish: "sticker" },
    sheet: sheet({ columns: 3, rows: 10, gapX: 0.125, marginX: 0.1875, marginY: 0.5 }),
    fonts: [],
    items: priceItems(false),
    variants: [
      { id: "a", name: "Regular", items: priceItems(false) },
      { id: "b", name: "Sale", items: priceItems(true) },
    ],
    rules: [{ id: "sale", variantId: "b", kind: "field", field: "sale", equals: "yes" }],
  },
};

export const BUILT_IN_PRESETS: TemplatePreset[] = [card, address, badge, cage, price];
// Button pins live in ./pins (they import the type from here, so they are added in ./index).
