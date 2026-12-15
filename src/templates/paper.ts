import type { DesignItem, Placement, Project, Sheet } from "../types";
import { box, field, rows, sheet, text, type TemplatePreset } from "./presets";

/** Panels on a page in a grid, each with an optional template, turn and mirror; `numberOf(row, col)` picks the record number. */
function grid(cols: number, rowCount: number, w: number, h: number, mx: number, my: number, each: (row: number, col: number) => Partial<Placement> & { number: number }): Placement[] {
  const out: Placement[] = [];
  for (let r = 0; r < rowCount; r++) for (let c = 0; c < cols; c++) out.push({ id: `g${r * cols + c}`, x: mx + c * w, y: my + r * h, ...each(r, c) });
  return out;
}
const code = (id: string, x: number, y: number, w: number, h: number, spec: NonNullable<DesignItem["code"]>, o: Partial<DesignItem> = {}): DesignItem =>
  ({ id, type: "code", x, y, w, h, code: spec, visible: true, ...o });
const SERIF = "Georgia, 'Times New Roman', serif";

/* ── Security access card (CR80, the credit-card size, standing upright) ───── */
const idFront = (color: string): DesignItem[] => [
  box("bg", 0, 0, 2.125, 3.375, "#ffffff"),
  box("band", 0, 0, 2.125, 0.55, color),
  field("org", 0.12, 0.14, 1.885, 0.28, "org", { fontSize: 10, weight: 700, color: "#ffffff", caps: true, letterSpacing: 80, align: "center", autoFit: "width", minFontSize: 6 }),
  // A person icon stands in for the photo, the same as on the student ID.
  box("photo", 0.5625, 0.75, 1.0, 1.25, "#e3e9e5", { radius: 6, radiusUnit: "px", stroke: color, strokeWidth: 1.5 }),
  box("head", 0.9125, 0.9, 0.3, 0.3, "#9aa8a0", { radius: 50, radiusUnit: "pct" }),
  box("shoulders", 0.7625, 1.28, 0.6, 0.72, "#9aa8a0", { radius: 0, radiusUnit: "px", radii: [30, 30, 0, 0] }),
  field("name", 0.12, 2.15, 1.885, 0.42, "name", { fontSize: 15, weight: 700, color: "#1f2d3a", align: "center", autoFit: "shrink", minFontSize: 9 }),
  field("title", 0.12, 2.57, 1.885, 0.25, "title", { fontSize: 9.5, color: "#51606d", align: "center" }),
  text("idnum", 0.12, 2.95, 1.885, 0.24, "ID {{id}}", { fontSize: 10, weight: 700, color: color, align: "center" }),
];
const idBack = (color: string): DesignItem[] => [
  box("bg", 0, 0, 2.125, 3.375, "#ffffff"),
  box("band", 0, 0, 2.125, 0.14, color),
  code("qr", 0.5125, 0.35, 1.1, 1.1, { content: { kind: "text", value: "{{id}}" }, fg: "#1f2d3a", bg: "#ffffff" }),
  text("return", 0.2, 1.65, 1.725, 0.8, "If found, please return to {{org}}.", { fontSize: 9, color: "#51606d", align: "center" }),
  code("bar", 0.2, 2.6, 1.725, 0.55, { symbology: "code128", content: { kind: "text", value: "{{id}}" }, showText: true, fg: "#1f2d3a", bg: "#ffffff" }),
];
const idCard: TemplatePreset = {
  id: "id-card", name: "Security access card",
  description: "An upright credit-card-size access or staff card with a a person icon for the photo, then a back with a QR code and barcode of the ID number. The fronts print first, then the backs, with the columns swapped so they line up when you print double-sided.",
  stock: "CR80 (2.125 × 3.375 in), upright · 9 per sheet",
  project: {
    version: 1, name: "Access cards", fileName: "sample-staff.csv",
    records: rows(["name", "title", "org", "id"], [
      ["Amelia Okonkwo", "Director of Portal Research", "Aperture Science", "100482"], ["Tomás Villanueva", "Senior Test Engineer", "Aperture Science", "100517"],
      ["Priya Raman", "Head of Gel Development", "Aperture Science", "100533"], ["Jonas Eriksen", "Chief Cake Decorator", "Aperture Science", "100561"],
      ["Wanjiru Kamau", "Materials Research Lead", "Aperture Science", "100602"], ["Sofia Marchetti", "Quantum Systems Developer", "Aperture Science", "100644"],
    ]),
    template: { width: 2.125, height: 3.375, finish: "card", cornerRadius: 0.25 },
    sheet: sheet({ columns: 3, rows: 3, marginX: 1.0625, marginY: 0.4375, placements: grid(3, 3, 2.125, 3.375, 1.0625, 0.4375, (r, c) => ({ number: r * 3 + c + 1, variantId: "front" })) }),
    pages: [
      { id: "front", name: "Fronts", sheet: sheet({ columns: 3, rows: 3, marginX: 1.0625, marginY: 0.4375, placements: grid(3, 3, 2.125, 3.375, 1.0625, 0.4375, (r, c) => ({ number: r * 3 + c + 1, variantId: "front" })) }) },
      { id: "back", name: "Backs", sheet: sheet({ columns: 3, rows: 3, marginX: 1.0625, marginY: 0.4375, placements: grid(3, 3, 2.125, 3.375, 1.0625, 0.4375, (r, c) => ({ number: r * 3 + (2 - c) + 1, variantId: "back" })) }) },
    ],
    plan: { group: 0, steps: [{ id: "s1", pageId: "front" }, { id: "s2", pageId: "back" }] },
    fonts: [],
    items: idFront("#d9661a"),
    variants: [{ id: "front", name: "Front", items: idFront("#d9661a") }, { id: "back", name: "Back", items: idBack("#d9661a") }],
  },
};

/* ── Student ID (CR80) with a photo placeholder and a barcode strip ────────── */
const studentItems: DesignItem[] = [
  box("bg", 0, 0, 3.375, 2.125, "#ffffff"),
  box("band", 0, 0, 3.375, 0.45, "#1b6e4c"),
  text("school", 0.15, 0.1, 3.075, 0.28, "Greendale Community College", { fontSize: 11, weight: 800, color: "#ffffff", caps: true, align: "center", letterSpacing: 60, autoFit: "width", minFontSize: 7 }),
  // A person icon stands in for the photo: a head and shoulders on a soft gray square.
  box("photo", 0.18, 0.62, 0.9, 1.0, "#e3e9e5", { radius: 6, radiusUnit: "px", stroke: "#1b6e4c", strokeWidth: 1.5 }),
  box("head", 0.48, 0.74, 0.3, 0.3, "#9aa8a0", { radius: 50, radiusUnit: "pct" }),
  box("shoulders", 0.33, 1.1, 0.6, 0.5, "#9aa8a0", { radius: 0, radiusUnit: "px", radii: [30, 30, 0, 0] }),
  field("first", 1.25, 0.6, 1.95, 0.32, "first", { fontSize: 17, weight: 700, color: "#1f2d3a", autoFit: "shrink", minFontSize: 9 }),
  field("last", 1.25, 0.9, 1.95, 0.32, "last", { fontSize: 17, weight: 800, color: "#1f2d3a", autoFit: "shrink", minFontSize: 9 }),
  text("role", 1.25, 1.24, 1.95, 0.2, "Student", { fontSize: 9, weight: 700, color: "#1b6e4c", caps: true, letterSpacing: 120 }),
  text("valid", 1.25, 1.44, 1.95, 0.2, "Valid through {{expires}}", { fontSize: 8, color: "#51606d" }),
  box("stripline", 0, 1.68, 3.375, 0.012, "#1b6e4c"),
  code("bar", 0.3, 1.72, 2.775, 0.38, { symbology: "code128", content: { kind: "text", value: "{{id}}" }, showText: true, fg: "#1f2d3a", bg: "#ffffff" }),
];
const studentId: TemplatePreset = {
  id: "student-id", name: "Student ID card",
  description: "A credit-card-size student ID for Greendale Community College: a person icon where the photo goes, first and last name, and a barcode strip along the bottom with the student number. Eight to a sheet.",
  stock: "CR80 (3.375 × 2.125 in) · 8 per sheet",
  project: {
    version: 1, name: "Student IDs", fileName: "sample-students.csv",
    records: rows(["first", "last", "id", "expires"], [
      ["Maya", "Delgado", "20481937", "May 2028"], ["Owen", "Whitaker", "20482214", "May 2028"], ["Priya", "Natarajan", "20483056", "May 2027"],
      ["Marcus", "Bellamy", "20483390", "Dec 2027"], ["Hana", "Kobayashi", "20484102", "May 2028"], ["Luis", "Ferreira", "20484765", "May 2027"],
    ]),
    template: { width: 3.375, height: 2.125, finish: "card", cornerRadius: 0.25 },
    sheet: sheet({ columns: 2, rows: 4, marginX: 0.875, marginY: 1.25, placements: grid(2, 4, 3.375, 2.125, 0.875, 1.25, (r, c) => ({ number: r * 2 + c + 1 })) }),
    fonts: [],
    items: studentItems,
  },
};

/* ── Event ticket ───────────────────────────────────────────────────────────── */
const ticketItems = (color: string): DesignItem[] => [
  box("bg", 0, 0, 5.5, 2, "#ffffff"),
  box("tape", 0, 0, 1.35, 2, color),
  field("type", 0.1, 0.2, 1.15, 0.7, "type", { fontSize: 13, weight: 800, color: "#ffffff", caps: true, align: "center", autoFit: "shrink", minFontSize: 8 }),
  text("admit", 0.1, 0.95, 1.15, 0.2, "ADMIT ONE", { fontSize: 7.5, weight: 700, color: "#ffffffcc", align: "center", letterSpacing: 120 }),
  text("number", 0.1, 1.45, 1.15, 0.3, "No. {{ticket}}", { fontSize: 10, weight: 700, color: "#ffffff", align: "center" }),
  { id: "perf", type: "line", x: 1.35, y: 0, w: 0, h: 2, stroke: "#9aa5ae", strokeWidth: 1, strokeStyle: "dashed", visible: true },
  field("event", 1.55, 0.14, 2.7, 0.5, "event", { fontSize: 20, weight: 800, color: "#1f2d3a", autoFit: "shrink", minFontSize: 11 }),
  text("when", 1.55, 0.68, 2.7, 0.24, "{{date}} · {{time}}", { fontSize: 11, weight: 700, color: color }),
  field("venue", 1.55, 0.94, 2.7, 0.22, "venue", { fontSize: 9.5, color: "#51606d" }),
  text("seat", 1.55, 1.22, 2.7, 0.26, "Sec {{section}}  ·  Row {{row}}  ·  Seat {{seat}}", { fontSize: 11, weight: 700, color: "#1f2d3a" }),
  text("bought", 1.55, 1.66, 2.7, 0.2, "Purchased {{purchased}} · Order {{order}}", { fontSize: 7, color: "#7a8793" }),
  code("qr", 4.3, 0.35, 1.0, 1.0, { content: { kind: "text", value: "{{ticket}}" }, fg: "#1f2d3a", bg: "#ffffff" }),
  text("price", 4.3, 1.45, 1.0, 0.25, "{{price}}", { fontSize: 11, weight: 700, color: "#1f2d3a", align: "center" }),
];
const ticket: TemplatePreset = {
  id: "event-ticket", name: "Event ticket",
  description: "A ticket with a colored tape and stub by ticket type (general admission, VIP or reserved), seat, date and time, when it was bought, and a QR code of the ticket number. The type column picks the tape color by rule.",
  stock: "5.5 × 2 in tickets · 5 per sheet",
  project: {
    version: 1, name: "Event tickets", fileName: "sample-tickets.csv",
    records: rows(["event", "date", "time", "venue", "type", "section", "row", "seat", "ticket", "purchased", "order", "price"], [
      ["Harbor Jazz Night", "Sat, Oct 18", "7:30 PM", "Pier 9 Theater", "General Admission", "—", "—", "Open", "000101", "Sep 2, 2:14 PM", "A-4410", "$25"],
      ["Harbor Jazz Night", "Sat, Oct 18", "7:30 PM", "Pier 9 Theater", "VIP", "A", "2", "7", "000102", "Sep 2, 2:15 PM", "A-4410", "$75"],
      ["Harbor Jazz Night", "Sat, Oct 18", "7:30 PM", "Pier 9 Theater", "Reserved Seat", "C", "11", "14", "000103", "Sep 5, 9:41 AM", "A-4427", "$40"],
      ["Harbor Jazz Night", "Sat, Oct 18", "7:30 PM", "Pier 9 Theater", "General Admission", "—", "—", "Open", "000104", "Sep 6, 6:03 PM", "A-4431", "$25"],
    ]),
    template: { width: 5.5, height: 2 },
    sheet: sheet({ columns: 1, rows: 5, marginX: 1.5, marginY: 0.5 }),
    fonts: [],
    items: ticketItems("#2f5f8a"),
    variants: [{ id: "ga", name: "General admission", items: ticketItems("#2f5f8a") }, { id: "vip", name: "VIP", items: ticketItems("#a9781b") }, { id: "res", name: "Reserved seat", items: ticketItems("#2f7f6a") }],
    rules: [{ id: "r-vip", variantId: "vip", kind: "field", field: "type", equals: "VIP" }, { id: "r-res", variantId: "res", kind: "field", field: "type", equals: "Reserved Seat" }],
  },
};

/* ── Folded thank-you / invitation card (A2, the most common size that fits letter paper) ── */
const frame = (color: string): DesignItem[] => [
  box("bg", 0, 0, 4.25, 5.5, "#fffdf8"),
  box("frame", 0.25, 0.25, 3.75, 5, "none", { stroke: color, strokeWidth: 1, radius: 4, radiusUnit: "px" }),
  box("frame2", 0.33, 0.33, 3.59, 4.84, "none", { stroke: color, strokeWidth: 0.5, radius: 3, radiusUnit: "px" }),
];
const SERIF2 = "Cormorant Garamond";
const thankYouItems = (kind: "cover" | "back" | "left" | "right"): DesignItem[] => {
  const color = "#8a5a44";
  if (kind === "cover") return [
    ...frame(color),
    // One style for the whole phrase, with the cover's content centered on the page.
    text("script", 0.4, 1.645, 3.45, 1.1, "Thank You", { fontFamily: SERIF2, fontSize: 64, weight: 400, italic: true, color, align: "center", autoFit: "width", minFontSize: 30 }),
    text("orn", 1.2, 2.895, 1.85, 0.3, "✦  ✦  ✦", { fontSize: 12, color, align: "center" }),
    text("to", 0.6, 3.345, 3.05, 0.3, "for {{name}}", { fontFamily: SERIF2, fontSize: 15, weight: 500, color: "#5b4a40", align: "center", caps: true, letterSpacing: 160, autoFit: "width", minFontSize: 8 }),
  ];
  if (kind === "back") return [box("bg", 0, 0, 4.25, 5.5, "#fffdf8"), text("from", 0.6, 4.7, 3.05, 0.3, "With love, {{from}}", { fontFamily: SERIF2, fontSize: 11, weight: 500, italic: true, color, align: "center" })];
  // A monogram almost as large as the page, faint like a watermark.
  if (kind === "left") return [box("bg", 0, 0, 4.25, 5.5, "#fffdf8"), text("mono", 0, -0.62, 4.25, 5.1, "{{initial}}", { fontFamily: SERIF2, fontSize: 290, weight: 600, color, opacity: 0.12, align: "center", autoFit: "off", overflow: "spill", lineHeight: 1 })];
  return [
    box("bg", 0, 0, 4.25, 5.5, "#fffdf8"),
    text("dear", 0.6, 0.9, 3.05, 0.45, "Dear {{name}},", { fontFamily: SERIF2, fontSize: 22, weight: 600, italic: true, color }),
    text("msg", 0.6, 1.5, 3.05, 2.5, "{{message}}", { fontFamily: SERIF2, fontSize: 14, weight: 500, color: "#3d3128", lineHeight: 1.5, autoFit: "shrink", minFontSize: 8 }),
    text("sign", 0.6, 4.3, 3.05, 0.5, "With love,\n{{from}}", { fontFamily: SERIF2, fontSize: 14, weight: 700, italic: true, color, align: "right" }),
  ];
};
const thankYou: TemplatePreset = {
  id: "folded-card", name: "Folded thank-you or invitation card",
  description: "A folded A2 card with four panels: the front cover, the back, and two inside pages, with a personal message for each person. Two cards fit on a sheet. Print the Outside pages, then put them back in to print the Inside pages. Works the same for invitations.",
  stock: "A2 folded card (4.25 × 5.5 in per panel) · 2 per sheet",
  project: {
    version: 1, name: "Thank-you cards", fileName: "sample-guests.csv",
    records: rows(["name", "initial", "message", "from"], [
      ["Maya", "M", "Thank you so much for the beautiful vase. It sits right on our windowsill and makes every morning brighter.", "Alex & Sam"],
      ["Daniel", "D", "We were so happy you could celebrate with us. Thank you for the thoughtful gift and for making the day even more special.", "Alex & Sam"],
      ["The Rivera family", "R", "Your generosity means the world to us. We can't wait to have you over for dinner soon.", "Alex & Sam"],
    ]),
    template: { width: 4.25, height: 5.5, finish: "card" },
    sheet: sheet({ columns: 2, rows: 2, marginX: 0, marginY: 0, placements: grid(2, 2, 4.25, 5.5, 0, 0, (r, c) => ({ number: r + 1, variantId: c === 0 ? "back" : "cover" })) }),
    pages: [
      { id: "outside", name: "Outside", sheet: sheet({ fold: "side", columns: 2, rows: 2, marginX: 0, marginY: 0, placements: grid(2, 2, 4.25, 5.5, 0, 0, (r, c) => ({ number: r + 1, variantId: c === 0 ? "back" : "cover" })) }) },
      { id: "inside", name: "Inside", sheet: sheet({ fold: "side", columns: 2, rows: 2, marginX: 0, marginY: 0, placements: grid(2, 2, 4.25, 5.5, 0, 0, (r, c) => ({ number: r + 1, variantId: c === 0 ? "left" : "right" })) }) },
    ],
    plan: { group: 0, steps: [{ id: "s1", pageId: "outside" }, { id: "s2", pageId: "inside" }] },
    fonts: [{ family: "Cormorant Garamond", source: "google" }],
    items: thankYouItems("cover"),
    variants: [{ id: "cover", name: "Front cover", items: thankYouItems("cover") }, { id: "back", name: "Back", items: thankYouItems("back") }, { id: "left", name: "Inside left", items: thankYouItems("left") }, { id: "right", name: "Inside right", items: thankYouItems("right") }],
  },
};

/* ── Place card / table tent (the top panel is turned upside down so it reads upright once folded) ── */
const tent = (side: "couple" | "guest"): DesignItem[] => {
  const color = "#8a6f3d";
  const base = [box("bg", 0, 0, 3.5, 2, "#fffdf8"), box("frame", 0.12, 0.12, 3.26, 1.76, "none", { stroke: color, strokeWidth: 0.75, radius: 4, radiusUnit: "px" })];
  if (side === "couple") return [...base,
    text("names", 0.25, 0.3, 3, 0.85, "Alex & Jordan", { fontFamily: "Great Vibes", fontSize: 40, weight: 400, color, align: "center", autoFit: "width", minFontSize: 14 }),
    text("orn", 1.2, 1.12, 1.1, 0.25, "✦", { fontSize: 12, color, align: "center" }),
    text("date", 0.25, 1.4, 3, 0.25, "JUNE 14, 2026", { fontSize: 8.5, weight: 600, color: "#5b4a40", letterSpacing: 200, align: "center" })];
  return [...base,
    text("res", 0.25, 0.3, 3, 0.25, "RESERVED FOR", { fontSize: 8, weight: 600, color: "#5b4a40", letterSpacing: 220, align: "center" }),
    text("guest", 0.25, 0.62, 3, 0.6, "{{guest}}", { fontFamily: SERIF, fontSize: 24, color: "#2e2418", align: "center", autoFit: "width", minFontSize: 11 }),
    text("table", 0.25, 1.38, 3, 0.25, "Table {{table}}", { fontSize: 10, weight: 600, color, align: "center" })];
};
const placeCard: TemplatePreset = {
  id: "place-card", name: "Table tent or place card",
  description: "A folded tent card: the couple's names on one side and “Reserved for” with the guest's name and table on the other. On the page the top panel is turned upside down (a page layout turn), so when the card folds in half both sides stand upright. Change either side to any two designs.",
  stock: "3.5 × 2 in per side, folded · 4 per sheet",
  project: {
    version: 1, name: "Place cards", fileName: "sample-guest-list.csv",
    records: rows(["guest", "table"], [["Maya Chen", "4"], ["Daniel Okafor", "4"], ["Priya Raman", "7"], ["Jonas Eriksen", "7"], ["Wanjiru Kamau", "2"], ["Sofia Marchetti", "2"]]),
    template: { width: 3.5, height: 2, finish: "card" },
    sheet: sheet({ fold: "tent", columns: 2, rows: 4, marginX: 0.75, marginY: 1, placements: grid(2, 4, 3.5, 2, 0.75, 1, (r, c) => ({ number: Math.floor(r / 2) * 2 + c + 1, variantId: r % 2 === 0 ? "couple" : "guest", rotation: r % 2 === 0 ? 180 : undefined })) }),
    fonts: [{ family: "Great Vibes", source: "google" }],
    items: tent("couple"),
    variants: [{ id: "couple", name: "Couple side", items: tent("couple") }, { id: "guest", name: "Guest side", items: tent("guest") }],
  },
};

/* ── Matching group shirts, printed as a mirror image for iron-on paper ─────── */
/** A line from one point to another, as an object. */
const seg = (id: string, x1: number, y1: number, x2: number, y2: number, color: string, width: number): DesignItem =>
  ({ id, type: "line", x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), lineFlipY: (x2 - x1) * (y2 - y1) < 0, stroke: color, strokeWidth: width, visible: true });
/** A brilliant-cut gemstone in a box at (x, y), w wide and h tall. */
function gem(x: number, y: number, w: number, h: number, color: string): DesignItem[] {
  const P = (u: number, v: number): [number, number] => [x + u * w, y + v * h];
  const edges: [string, [number, number], [number, number]][] = [
    ["top", [0.2, 0], [0.8, 0]], ["tr", [0.8, 0], [1, 0.32]], ["br", [1, 0.32], [0.5, 1]], ["bl", [0.5, 1], [0, 0.32]], ["tl", [0, 0.32], [0.2, 0]],
    ["girdle", [0, 0.32], [1, 0.32]],
    ["c1", [0.2, 0], [0.34, 0.32]], ["c2", [0.8, 0], [0.66, 0.32]], ["c3", [0.5, 0], [0.34, 0.32]], ["c4", [0.5, 0], [0.66, 0.32]],
    ["p1", [0.34, 0.32], [0.5, 1]], ["p2", [0.66, 0.32], [0.5, 1]],
  ];
  return edges.map(([id, a, b]) => seg(`gem-${id}`, ...P(...a), ...P(...b), color, 1.6));
}
const INK = "#111111";
const shirtItems: DesignItem[] = [
  // A ring with a diamond, between two fine rules.
  box("rule-l", 0.55, 0.78, 1.5, 0.02, INK), box("rule-r", 2.95, 0.78, 1.5, 0.02, INK),
  box("ring", 2.2, 0.5, 0.6, 0.6, "none", { stroke: INK, strokeWidth: 3, radius: 50 }),
  // A gemstone drawn as fine black lines (crown, girdle and pavilion with facets): a clean vector that prints black.
  ...gem(2.22, 0.02, 0.56, 0.46, INK),
  text("name", 0.2, 1.2, 4.6, 1.6, "{{name}}", { fontFamily: "Great Vibes", fontSize: 110, weight: 400, color: INK, align: "center", autoFit: "fit", minFontSize: 36 }),
  // The label follows a gentle smile under the name.
  text("label", 0.6, 0.05, 3.8, 3.8, "{{label}}", { fontFamily: "Playfair Display", fontSize: 26, weight: 600, color: INK, caps: true, letterSpacing: 220, align: "center", curve: { start: 180, side: "inside" } }),
  box("gem2", 2.4, 4.3, 0.2, 0.2, INK, { rotation: 45 }),
  box("rule-bl", 1.1, 4.4, 1.1, 0.02, INK), box("rule-br", 2.8, 4.4, 1.1, 0.02, INK),
];
const transfer: TemplatePreset = {
  id: "iron-on-transfer", name: "Group shirts, mirrored for iron-on",
  description: "Matching shirts for a bachelorette getaway or family reunion: each person's first name with a label such as Bride, Bridesmaid, Mom or Daughter. Cards are mirror images (Mirror image is on in the page layout) so the design reads correctly after you iron it on. Turn it off for any normal print.",
  stock: "5 × 5 in transfers · 2 per sheet",
  project: {
    version: 1, name: "Group shirts", fileName: "sample-shirts.csv",
    records: rows(["name", "label"], [["Ashleigh", "Bride"], ["Madison", "Maid of Honor"], ["Maddie", "Bridesmaid"], ["Carol", "Mom"], ["Riley", "Daughter"], ["Jess", "Bridesmaid"], ["Nana", "Grandma"]]),
    template: { width: 5, height: 5, finish: "shirt", material: "#f4b6c2" },
    sheet: sheet({ columns: 1, rows: 2, marginX: 1.75, marginY: 0.5, placements: grid(1, 2, 5, 5, 1.75, 0.5, (r) => ({ number: r + 1, mirror: true })) }),
    fonts: [{ family: "Great Vibes", source: "google" }, { family: "Playfair Display", source: "google" }],
    items: shirtItems,
  },
};

/* ── Library book label ────────────────────────────────────────────────────── */
const libraryItems: DesignItem[] = [
  box("bg", 0, 0, 4, 2, "#ffffff"),
  box("rail", 0, 0, 0.12, 2, "#2f5f8a"),
  text("lib", 0.28, 0.14, 2.6, 0.2, "Riverbend Public Library", { fontSize: 7.5, weight: 700, color: "#2f5f8a", caps: true, letterSpacing: 140 }),
  field("title", 0.28, 0.38, 2.6, 0.62, "title", { fontSize: 17, weight: 800, color: "#1f2d3a", autoFit: "shrink", minFontSize: 9 }),
  text("author", 0.28, 1.02, 2.6, 0.26, "by {{author}}", { fontSize: 11, weight: 600, italic: true, color: "#3d4a55", autoFit: "shrink", minFontSize: 7 }),
  text("pub", 0.28, 1.34, 2.6, 0.22, "{{publisher}}, {{published}}", { fontSize: 8.5, color: "#51606d", overflow: "truncate" }),
  text("isbn", 0.28, 1.64, 2.6, 0.22, "ISBN {{isbn}}", { fontSize: 9, weight: 700, color: "#1f2d3a", letterSpacing: 30 }),
  code("qr", 2.95, 0.45, 0.9, 0.9, { content: { kind: "text", value: "https://catalog.riverbend.example/isbn/{{isbn}}" }, fg: "#1f2d3a", bg: "#ffffff" }),
  text("scan", 2.8, 1.42, 1.2, 0.2, "Scan for the catalog", { fontSize: 6.5, color: "#7a8793", align: "center" }),
];
const libraryLabel: TemplatePreset = {
  id: "library-book-label", name: "Library book label",
  description: "A label for the inside of a book: title, author, publisher and publication date, the ISBN, and a QR code that opens the book's catalog page. The ISBN column fills in the QR code.",
  stock: "Avery 5163 (4 × 2 in) · 10 per sheet",
  project: {
    version: 1, name: "Book labels", fileName: "sample-books.csv",
    records: rows(["title", "author", "publisher", "published", "isbn"], [
      ["The Hobbit", "J. R. R. Tolkien", "Houghton Mifflin", "1937", "9780547928227"],
      ["Becoming", "Michelle Obama", "Crown", "2018", "9781524763138"],
      ["Educated", "Tara Westover", "Random House", "2018", "9780399590504"],
      ["Station Eleven", "Emily St. John Mandel", "Knopf", "2014", "9780385353304"],
      ["Braiding Sweetgrass", "Robin Wall Kimmerer", "Milkweed Editions", "2013", "9781571313560"],
      ["Pride and Prejudice", "Jane Austen", "Penguin Classics", "2002", "9780141439518"],
    ]),
    template: { width: 4, height: 2, finish: "sticker" },
    sheet: sheet({ columns: 2, rows: 5, gapX: 0.1875, marginX: 0.15625, marginY: 0.5 }),
    fonts: [],
    items: libraryItems,
  },
};

/* ── Banner: one big design cut across several taped-together pages (the old Print Shop banner) ── */
const BANNER_W = 50, BANNER_H = 8;
/** A row of dots along a line, alternating two colors: made with the linear Repeater. */
const dots = (id: string, y: number, a: string, b: string): DesignItem =>
  ({ id, type: "repeater", x: 0.4, y, w: BANNER_W - 0.8, h: 0.42, fill: a, stroke: "none", name: "Border dots", visible: true, repeater: { mode: "linear", shape: "circle", place: "even", count: 62, inner: 0, fill2: b } });
/** A sunburst of pie slices made with the radial Repeater, with a white disc and a star in the middle. */
const burst = (id: string, x: number): DesignItem[] => [
  { id, type: "repeater", x, y: 1.5, w: 5, h: 5, fill: "#ff8a65", stroke: "none", name: "Sunburst", visible: true, repeater: { mode: "radial", shape: "wedge", count: 16, inner: 0, gap: 0.03, fill2: "#ffc857" } },
  box(`${id}disc`, x + 1.2, 2.7, 2.6, 2.6, "#fff8ec", { radius: 50, radiusUnit: "pct", name: "Sunburst center" }),
  text(`${id}star`, x + 1.2, 3.05, 2.6, 1.9, "★", { fontSize: 96, color: "#ff8a65", align: "center", weight: 400 }),
];
const bannerItems = (): DesignItem[] => [
  box("bg", 0, 0, BANNER_W, BANNER_H, "#fff8ec"),
  dots("top", 0.4, "#ff8a65", "#ffc857"),
  dots("bottom", BANNER_H - 0.82, "#2a9d8f", "#ffc857"),
  ...burst("l", 1.2),
  ...burst("r", BANNER_W - 6.2),
  text("message", 8, 1.0, 34, 3.9, "{{message}}", { field: "message", fontFamily: "Pacifico", fontSize: 200, weight: 400, color: "#d1495b", align: "center", autoFit: "width", minFontSize: 40 }),
  text("name", 8, 5.0, 34, 1.9, "{{name}}", { field: "name", fontFamily: "Fredoka", fontSize: 100, weight: 600, color: "#1d6f66", align: "center", caps: true, letterSpacing: 60, autoFit: "width", minFontSize: 30 }),
];
const banner: TemplatePreset = {
  id: "banner", name: "Banner (cut across several pages)",
  description: "A party banner 50 inches wide and 8 inches tall, saying Happy Birthday, Congratulations or anything you type, with a dotted border and sunbursts made with the Repeater. It is cut into five landscape Letter pages with a half-inch overlap. Print them, trim along the guides, and tape them together. Page layout shows how it is tiled.",
  stock: "50 × 8 in banner · 5 landscape Letter pages per banner",
  project: {
    version: 1, name: "Banners", fileName: "sample-banners.csv",
    records: rows(["message", "name"], [["Happy Birthday", "Emma"], ["Congratulations", "Graduates"], ["Welcome Home", "Dad"]]),
    template: { width: BANNER_W, height: BANNER_H },
    sheet: sheet({ pageWidth: 11, pageHeight: 8.5, marginX: 0.25, marginY: 0.25, tile: { overlap: 0.5, marks: true } }),
    fonts: [{ family: "Pacifico", source: "google" }, { family: "Fredoka", source: "google" }],
    items: bannerItems(),
  },
};

export const PAPER_PRESETS: TemplatePreset[] = [idCard, studentId, libraryLabel, ticket, thankYou, placeCard, transfer, banner];
