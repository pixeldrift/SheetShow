import type { TileSpec } from "./lib/tiles";
import type { RepeaterSpec } from "./lib/repeater";
import type { Poly } from "./lib/polystar";
import type { TextCurve } from "./lib/curve";
import type { CodeContent } from "./lib/codeContent";
import type { Ecc, ModuleShape } from "./lib/qr";
export type RecordRow = Record<string, string>;
export type Workspace = "template" | "layout";

/** The character-level settings a stretch of text can override. Anything not set comes from the text object itself. */
export type CharStyle = {
  fontFamily?: string; fontSize?: number; color?: string; weight?: number; italic?: boolean; underline?: boolean; letterSpacing?: number;
  caps?: boolean;
  /** Paragraph settings (a paragraph is the text between line breaks): the style at its first character rules it. */
  align?: "left" | "center" | "right"; lineHeight?: number;
};
/** A stretch of the template text (character positions in the text as typed, field tags counted as their raw {{…}} text) with its own style. */
export type TextRun = { from: number; to: number; style: CharStyle };

export type DesignItem = {
  id: string;
  type: "text" | "rect" | "image" | "line" | "code" | "repeater";
  /** For a repeater: shapes or your own objects repeated around a circle (radial) or along a line (linear). Lengths in inches. */
  repeater?: RepeaterSpec;
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  field?: string;
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  weight?: number;
  italic?: boolean;
  underline?: boolean;
  /** Shown in capital letters (the text itself is left as typed). */
  caps?: boolean;
  /** A name you gave this object in the Layers list. */
  name?: string;
  /** Tracking: extra space between letters, in thousandths of an em (negative tightens). */
  letterSpacing?: number;
  /** Pair kerning (the font's built-in adjustments between certain letters). On unless set to false. */
  kerning?: boolean;
  lineHeight?: number;
  /** Wrap text to the box width (default true). */
  wrap?: boolean;
  /** Degrees clockwise, about the item's center. */
  rotation?: number;
  /** Text scaling: shrink to fit the box, shrink to fit one line's width, or fit exactly (grow or shrink). */
  autoFit?: "off" | "shrink" | "width" | "fit";
  /** What happens to text that still doesn't fit: spill past the box (default), clip at the box edge, cut whole words/lines off, or cut off with an ellipsis ("truncate"). */
  overflow?: "spill" | "clip" | "cut" | "truncate";
  /** Floor (pt) for the shrinking modes. */
  minFontSize?: number;
  /** Space (inches) between the text and the edge of its box; useful when the text has a background or frame. */
  padding?: number;
  /** Individual paddings (top, right, bottom, left) in inches; overrides `padding`. */
  paddings?: [number, number, number, number];
  /** A QR code object: what it says (merged per record) and how it looks. The logo in the middle is `assetId`. */
  code?: CodeSpec;
  /** Text set along a circle instead of straight (see lib/curve.ts). */
  curve?: TextCurve;
  /** Outline around the letters, in points, drawn outside the fill so text stays readable on busy backgrounds. */
  textStroke?: { color: string; width: number };
  /** Fill the box and crop the overflow (default), fit inside it with no crop, or stretch to the box exactly (the picture is distorted). */
  imageFit?: "cover" | "contain" | "stretch";
  /** Mirror the object left to right and/or top to bottom (its text and picture too). */
  flipX?: boolean; flipY?: boolean;
  /** How much of each edge of a picture is trimmed away (fractions of the picture). */
  crop?: { l: number; t: number; r: number; b: number };
  /** Color treatment for a picture: hue, saturation, brightness, black and white, a tint or recolor, and a cutout. */
  imageFx?: ImageFx;
  /** A picture from the image library. */
  assetId?: string;
  /** Makes the picture data-driven: each record resolves its own image. */
  imageSource?: ImageSource;
  /** Shown when a data-driven picture finds no match. */
  fallbackAssetId?: string;
  /** Manual per-record choices for a data-driven picture, keyed by record id. */
  overrides?: Record<string, string>;
  /** Corner radius: a percentage of the shorter side (50 = fully round) CSS pixels, or inches, per `radiusUnit` (default %). */
  /** Resizing keeps the width-to-height ratio. */
  lockAspect?: boolean;
  radius?: number;
  /** A rectangle drawn as a polygon or star instead: `points` corners, `inner` the inner size in percent (100 is a plain polygon). See lib/polystar.ts. */
  poly?: Poly;
  radiusUnit?: "pct" | "px" | "in";
  /** Individual corners (top-left, top-right, bottom-right, bottom-left) in the same unit; overrides `radius`. */
  radii?: [number, number, number, number];
  /** Frame / border thickness in points. */
  strokeWidth?: number;
  /** Character styles inside one text object: parts of the text that differ from the rest. */
  runs?: TextRun[];
  /** Border line style (default solid). */
  strokeStyle?: "solid" | "dashed" | "dotted";
  /** A line runs between two corners of its box. By default it starts at the top left and ends at the bottom right; these flip where it starts. */
  lineFlipX?: boolean;
  lineFlipY?: boolean;
  /** What the line starts and ends with. */
  capStart?: "none" | "arrow" | "dot";
  capEnd?: "none" | "arrow" | "dot";
  opacity?: number;
  shadow?: Shadow;
  /** Objects sharing a groupId move, rotate and scale together. The name is repeated on every member. */
  groupId?: string;
  groupName?: string;
  /** Groups inside that group, outer to inner (see lib/groups.ts). */
  inner?: { id: string; name?: string }[];
  /** Conditional formatting: show/hide this object or restyle it depending on a record's values. */
  /**
   * Set on every member of a group that stacks: its objects (rows, found as bands side by side) follow one another, and a row
   * with nothing to show disappears and closes the gap. Spacing between rows is kept as designed unless `gap` (inches) is set.
   */
  stack?: { dir: "down" | "right"; gap?: number };
  rules?: ConditionalRule[];
  /** When several rules match: apply only the first (default) or all of them, later ones winning. */
  rulesMode?: "first" | "all";
  /** Derived while editing, never saved: hidden by a rule for the record being previewed (drawn faded so it stays selectable). */
  _ruleHidden?: boolean;
  align?: "left" | "center" | "right";
  fill?: string;
  stroke?: string;
  src?: string;
  assetName?: string;
  visible?: boolean;
  locked?: boolean;
  /** A guide for the designer (a scan, a mock-up): shown while designing, never printed. Usually semi-transparent. */
  reference?: boolean;
};

export type Guide = { id: string; axis: "x" | "y"; position: number };

/** Pan is the offset (px) of the page center from the viewport center. */
export type View = { zoom: number; pan: { x: number; y: number }; fitted: boolean };

/**
 * Bleed: artwork that runs past the trim edge so a slightly off cut leaves no white sliver. `auto` uses the largest the sheet allows.
 * On a custom layout, `policy` says what gives when the amount doesn't fit: "limit" holds the bleed to what fits, "grow" widens the gaps.
 */
export type Bleed = { amount: number; auto: boolean; policy: "limit" | "grow" };
/** `shape: "round"` makes the template a circle (width = height): the trim, margin and bleed lines are all circles. */
export type Template = { width: number; height: number; /** Grows or shrinks with each record's content along one axis. `anchor` is the edge that stays put; `min` is the smallest size (inches). */ grow?: { axis: "height" | "width"; anchor?: "start" | "center" | "end"; min?: number }; shape?: "round"; /** Corner radius in inches, shown in the face and finish views (never printed). Unset: what its finish usually has (label stock is softly rounded). */ cornerRadius?: number; /** What it looks like as a physical thing in the "as made" view (see lib/finish.ts). Unset: a button when round, otherwise plain. */ finish?: "plain" | "card" | "sticker" | "badge" | "button" | "shirt"; /** The color of what it prints on (a pink shirt, a cream paper stock), shown behind the artwork on the canvas and never printed. */ material?: string; /** For the T-shirt look: the shirt size and where the design sits on it (see lib/shirt.ts). */ shirt?: { size?: "youth" | "s" | "m" | "l" | "xl" | "xxl"; position?: "center" | "left" | "full" }; /** Shown with a plastic sheen in the preview (never printed). */ glossy?: boolean; margins?: { top: number; right: number; bottom: number; left: number }; bleed?: Bleed };

/**
 * One copy of the individual template on a page. `number` is its position among the records on this sheet: cards with the same
 * number show the same record, and each higher number is the next record. `variantId` picks a template (unset = by the alternating rules).
 */
export type Placement = { id: string; /** A flowed card's own width and height (inches); set only on sheets that flow by content. */ w?: number; h?: number; x: number; y: number; number: number; variantId?: string; /** Turned clockwise in quarter turns; x and y are the corner of the turned card's footprint. */ rotation?: 0 | 90 | 180 | 270; /** Printed as a mirror image (left and right swapped), for iron-on and transfer paper. */ mirror?: boolean };

export type Sheet = {
  pageWidth: number;
  pageHeight: number;
  columns: number;
  rows: number;
  gapX: number;
  gapY: number;
  marginX: number;
  marginY: number;
  repeatMode: "same" | "next";
  /** The order records fill a grid: across each row first (default) or down each column first. */
  fillOrder?: "rows" | "columns";
  /** Cards take the height their record needs and follow each other down the columns (or across the rows), starting a new sheet when one fills. */
  flow?: boolean;
  /** A hand-arranged page. Unset means the columns, rows, gaps and margins above lay the cards out. */
  placements?: Placement[];
  cropMarks: boolean;
  /** Set to print the template (a large design) across several pages, each showing one window of it. */
  tile?: TileSpec;
  /** How this page folds, so the editor can draw the fold lines and the Mockup can show the folded piece. */
  fold?: "side" | "top" | "tent";
  /** Output order: sort records by this field (unset = the data table's order). */
  sortField?: string;
  sortDir?: 1 | -1;
  /** Alternating-template rules count by record order (default) or by position on each sheet. */
  variantBasis?: "record" | "slot";
};

export type LabelPreset = {
  code: string; name: string; width: number; height: number;
  columns: number; rows: number; gapX: number; gapY: number; marginX: number; marginY: number;
  /** Page size in inches; Letter portrait when absent. */
  pageWidth?: number; pageHeight?: number;
  shape?: "rect" | "round"; cornerRadius?: number;
  /** Avery's own category, and the other product numbers that share this exact layout. */
  category?: string; aliases?: string[];
};

export type RecordMeta = { recordNumber: number; pageNumber: number; recordCount: number; pageCount: number };

export type FontEntry = { family: string; source: "google" | "local" | "custom" };

/**
 * A document can have several page designs (a letter, a badge sheet, the back of a page…) and a print plan: for each packet of
 * records, which page designs print, in order. `group` is how many records make a packet (0 = all of them together, so every page
 * prints for all records before the next page starts). `when` limits a step to some packets (odd ones, every third…).
 */
export type PageMeta = { id: string; name: string };
export type StepRule = { every: number; start: number };
export type PlanStep = { id: string; pageId: string; when?: StepRule };
export type Plan = { group: number; steps: PlanStep[] };

export type Project = {
  version: 1;
  name: string;
  fileName: string;
  records: RecordRow[];
  items: DesignItem[];
  /** The label itself. `margins` (inches) is an inner safe area, drawn as a dashed guide on the template and never printed. */
  template: Template;
  /** The first page design; `pages` (when present) lists them all, with this one first. */
  sheet: Sheet;
  pages?: { id: string; name: string; sheet: Sheet }[];
  plan?: Plan;
  fonts: FontEntry[];
  /** Extra templates that rules can assign to records. `items` stays the first template for older files. */
  variants?: { id: string; name: string; items: DesignItem[] }[];
  rules?: VariantRule[];
  overrides?: Record<string, InstanceOverride>;
  /** Print this many copies of the sheet without using the data table (for designs that are pictures only). Unset: use the records. */
  copies?: number;
};

/** Picture color effects. Saturation, brightness and contrast are percentages where 100 leaves the picture unchanged; hue is in degrees. */
export type ImageFx = {
  hue?: number; saturation?: number; brightness?: number; contrast?: number;
  grayscale?: boolean;
  /** multiply: tint, like a colored filter; solid: fill, every visible pixel becomes this color (keeping the picture's shape), by `amount`. */
  overlay?: { mode: "multiply" | "solid"; color: string; amount: number };
  /** Make black or white (and what is close to it) transparent. `amount` is how much of the dark or light range goes. */
  cutout?: { remove: "black" | "white"; amount: number };
};
export type ImageSource = { mode: "column"; column: string } | { mode: "pattern"; pattern: string };
/** Offsets and blur in points. A glow is a shadow with no offset. */
export type Shadow = { x: number; y: number; blur: number; color: string; opacity: number };

/** Image library entry. The pixels live in IndexedDB. */
export type Asset = { id: string; name: string; path: string; width: number; height: number; bytes: number; /** Where a downloaded web picture came from. */ sourceUrl?: string };

/** One of several templates that can be combined into a single output (e.g. alternating colors). */
export type Variant = { id: string; name: string };
/** Which template a record uses: every n-th record starting at `start` (CSS-style 2n+1), or when a field equals a value. First match wins. */
export type VariantRule = { id: string; variantId: string } & (
  | { kind: "nth"; every: number; start: number }
  | { kind: "field"; field: string; equals: string }
);

/** A patch where `null` means "remove this property" (so it survives being saved as JSON). */
export type ItemPatch = { [K in keyof DesignItem]?: DesignItem[K] | null };
/** Hand edits to one record's copy of the template. (`off` was a paused state in older files; it is dropped when a file opens.) */
export type InstanceOverride = { off?: boolean; items: Record<string, ItemPatch> };

export type ConditionOp =
  | "equals" | "notEquals" | "contains" | "notContains" | "startsWith" | "endsWith" | "oneOf"
  | "empty" | "notEmpty" | "gt" | "gte" | "lt" | "lte";
export type Condition = { id: string; field: string; op: ConditionOp; value: string };
/** `all` = AND, `any` = OR, `none` = NOT (any of them). */
export type ConditionGroup = { match: "all" | "any" | "none"; conditions: Condition[] };
/** The properties a rule is allowed to change. */
export type RuleStyle = Partial<Pick<DesignItem, "color" | "fill" | "stroke" | "opacity" | "weight" | "italic" | "fontSize" | "text" | "radius">>;
/** `when: null` is an "otherwise" rule: it applies when no earlier rule matched. */
export type ConditionalRule = { id: string; when: ConditionGroup | null; effects: { visible?: boolean; set?: RuleStyle } };

export type CodeSpec = {
  /** QR code (default) or a Code 128 barcode, which says plain text. */
  symbology?: "qr" | "code128";
  /** Barcode: print the text under the bars. */
  showText?: boolean;
  content: CodeContent;
  ecc?: Ecc;
  shape?: ModuleShape;
  /** Module and background colors; a background of "none" leaves the card showing through. */
  fg?: string; bg?: string;
  /** Share of the code's width the logo covers (0 to 0.3). */
  logoSize?: number;
};
