import type { Finish } from "../../lib/finish";
import type { DrawerChrome } from "../DrawerChrome";
import type { Bleed, CharStyle, DesignItem, LabelPreset, PageMeta, Placement, Plan, Sheet, Template, TextRun } from "../../types";
import type { FontLibrary } from "../../hooks/useFontLibrary";
import { type ImageTools } from "../ItemStyleSections";
import { VariantsSection } from "../VariantSections";
import type { PrinterCalibration } from "../../hooks/usePrinterCalibration";

export type Props = {
  workspace: "template" | "layout";
  items: DesignItem[];
  selectedItems: DesignItem[];
  onSelect: (ids: string[], additive?: boolean) => void;
  fontLibrary: FontLibrary;
  onRotateBy: (degrees: number) => void;
  imageTools: ImageTools;
  /** Grouping: the selection is exactly one group / could be grouped, plus the actions. */
  groups: {
    wholeGroup: boolean; canGroup: boolean; onGroup: () => void; onUngroup: () => void; onRepeat: () => void; onRelease: () => void; onCopiesToLayers: () => void; onEditRepeater: (id: string) => void;
    onRename: (groupId: string, name: string) => void; onUpdateMany: (ids: string[], patch: Partial<DesignItem>, coalesce?: string) => void; onSelectGroupOf: (id: string) => void;
  };
  /** Alternating templates editor. */
  variants: React.ComponentProps<typeof VariantsSection>;
  fields: string[];
  /** Set while editing one record's copy of the template in page layout. */
  /** Edit just the previewed record's copy of the selected object (or stop doing so). Null when it does not apply to the selection. */
  override?: { active: boolean; onToggle: () => void; recordLabel: string } | null;
  /** Page layout: start editing a record's copy by clicking on a sheet. */
  onEditCopies?: () => void;
  instance?: { recordLabel: string; onResetInstance: () => void; onShowOverrides?: () => void; editedCount?: number } | null;
  /** Page layout: discard every record's overrides at once. */
  onDiscardAllOverrides: () => void;
  editedList: { recordId: string; label: string }[];
  onJumpInstance: (recordId: string) => void;
  onResetInstanceById: (recordId: string) => void;
  onAudit: (itemId?: string | null) => void;
  printer: PrinterCalibration;
  onCalibrationSheet: () => void;
  /** Text-fit problems on the sheet being shown. */
  auditCount: number;
  /** For the selected text: whether it fits, across the records being printed. */
  fitNote?: { text: string; bad: boolean } | null;
  onUpdate: (id: string, patch: Partial<DesignItem>, coalesce?: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  /** Drag-and-drop in the layer list: put `id` above/below `targetId`. */
  onReorder: (id: string, targetId: string, above: boolean, asGroup: boolean) => void;
  templateWidth: number;
  /** Make the template a circle (its height follows its width) or a rectangle again. */
  onTemplateRound: (round: boolean) => void;
  /** The physical look shown in the "as made" view (see lib/finish.ts), and its setter. */
  templateRadius: number; onTemplateRadius: (radius: number) => void;
  templateGrow: import("../../types").Template["grow"]; onTemplateGrow: (grow: import("../../types").Template["grow"]) => void;
  templateGlossy: boolean; onTemplateGlossy: (glossy: boolean) => void;
  templateShirt?: Template["shirt"]; onTemplateShirt: (shirt: Template["shirt"]) => void; templateMaterial?: string; onTemplateMaterial: (color: string | undefined) => void;
  templateFinish: Finish; onTemplateFinish: (finish: Finish) => void;
  /** Styling part of a text: the highlighted range, and how to restyle just that range (or the whole text when none). */
  text: { sel: TextSel | null; onSelect: (sel: TextSel | null) => void; onChar: (id: string, change: CharStyle) => void; onText: (id: string, text: string, runs?: TextRun[]) => void };
  /** Page layout: the page designs and the print plan, and the settings every page shares (record order). */
  pages: {
    list: PageMeta[]; activeId: string; plan: Plan; summary: string; sheetCount: number; perSheet: Record<string, number>;
    onActivate: (id: string) => void; onRename: (id: string, name: string) => void; onDuplicate: (id: string) => void; onBack: (id: string) => void; onDelete: (id: string) => void; onAdd: () => void; onPlan: (plan: Plan) => void;
  };
  shared: Sheet; onShared: (patch: Partial<Sheet>) => void;
  /** Page layout: the cards on the sheet and the record numbering. */
  cards: {
    custom: boolean; mode: "same" | "each" | "custom"; count: number; perSheet: number; selected: Placement | null; templates: { id: string; name: string }[];
    /** Sheets to print without using the data (pictures-only designs); unset prints the records. */
    copies?: number; onCopies: (copies: number | undefined) => void;
    onFill: (series: { variantId: string; count: number }[], same: boolean) => void;
    onNumberAll: (mode: "same" | "each") => void; onReset: () => void; onNumber: (n: number) => void; onTemplate: (id: string | undefined) => void;
    onPosition: (x: number, y: number) => void; onRotate: (turn: 0 | 90 | 180 | 270) => void; onMirror: (mirror: boolean) => void; onDuplicate: () => void; onDelete: () => void; onAdd: () => void;
  };
  /** The picture being cropped on the canvas, and the switch for it. */
  crop?: { id: string | null; onToggle: (id: string) => void };
  bleed?: Bleed; bleedInfo: { max: number; effective: number; standard: boolean; custom: boolean; edgeLimited: boolean }; onBleed: (bleed: Bleed | undefined) => void;
  templateMargins?: { top: number; right: number; bottom: number; left: number }; onTemplateMargins: (margins: { top: number; right: number; bottom: number; left: number }) => void;
  templateHeight: number;
  onTemplateSize: (width: number, height: number) => void;
  /** Resizing the template scales every object with it (the proportions stay). */
  scaleWithSize: boolean; onScaleWithSize: (on: boolean) => void;
  onPreset: (preset: LabelPreset) => void;
  /** Sets the template and page layout for a round button pin size. */
  onPin: (size: import("../../lib/pins").PinSize) => void;
  sheet: Sheet;
  onSheet: (patch: Partial<Sheet>) => void;
  pageCount: number;
  overflow: boolean;
  onClose: () => void;
  chrome: DrawerChrome;
};

export const NO_MIXED: ReadonlySet<string> = new Set();
export type TextSel = { id: string; from: number; to: number };
export type MultiInfo = { ids: string[]; allText: boolean; allImage: boolean; mixed: ReadonlySet<string> };
