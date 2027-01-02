import { useContentsEdit } from "./hooks/useContentsEdit";
import { ConfirmHost } from "./components/ConfirmHost";
import { askConfirm } from "./lib/ask";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toCurved } from "./lib/curve";
import { Layers, ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpToLine, BoxSelect, ClipboardPaste, Copy, CopyPlus, Group as GroupIcon, Lock, Maximize, Repeat, Scissors, Trash2, Ungroup, Unlock, Braces, Eye, ChevronLeft, ChevronRight, GripVertical, Hash, LayoutTemplate, PencilLine, Redo2, SlidersHorizontal, Type, Undo2 } from "lucide-react";
import { GlobalWorkerOptions } from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { CharStyle, DesignItem, TextRun, Guide, PageMeta, Placement, Plan, InstanceOverride, ItemPatch, LabelPreset, Project, RecordRow, Sheet, Variant, VariantRule, View, Workspace } from "./types";
import { tokenFields, upgradeProject } from "./lib/merge";
import { DEFAULT_SNAP_OPTIONS, type SnapOptions } from "./lib/smartSnap";
import { shapeSource } from "./lib/repeater";
import { fitTemplate } from "./lib/flow";
import { ContextMenu, type MenuEntry } from "./components/ContextMenu";
import { PX_PER_IN, clamp, fieldDisplayName, isPlaceholderData, isPlaceholderDesign, specialFields, starterItems, starterRecords, uid, valueFor } from "./lib/data";
import { applyOverride, changeOverride, diffToPatches, hasEdits, isVariable, overriddenObjectIds, overriddenRecords, pickVariant, resolveInstance, pictureTargetIn, toItemPatch, withItemPatch } from "./lib/instances";
import { applyConditions } from "./lib/conditions";
import { cloneItems, expandToGroups, groupItems, moveLayerTo, reorderSelection, type ArrangeMode, nextGroupName, renameGroup as renameGroupIn, ungroupItems, unitsOf } from "./lib/groups";
import { instanceIssues, itemLabel, recordLabel, textProblem, type Issue, type TextProblemKind } from "./lib/audit";
import { checkImageUrls } from "./lib/webImages";
import { layoutText } from "./lib/text";
import { TextAuditDialog } from "./components/TextAuditDialog";
import { usePrinterCalibration } from "./hooks/usePrinterCalibration";
import { TemplateGalleryDialog } from "./components/TemplateGalleryDialog";
import { CardShapeContext } from "./components/CardShape";
import { HelpDialog } from "./components/HelpDialog";
import { WelcomeDialog } from "./components/WelcomeDialog";
import { TapTips } from "./components/TapTips";
import { Spark } from "./components/Spark";
import { isFirstRun, shouldWelcome, useGuide } from "./lib/guide";
import { OutputView } from "./components/OutputView";
import { TourOverlay } from "./components/TourOverlay";
import type { TourId } from "./lib/tours";
import { useHistory } from "./hooks/useHistory";
import { useFontLibrary } from "./hooks/useFontLibrary";
import { aabb, alignItems, boundsOf, centerOf, distributeItems, rotateAbout, type AlignMode, type Transform } from "./lib/align";
import { applyMapping, boundFields, suggestMapping } from "./lib/mapping";
import { MappingDialog } from "./components/MappingDialog";
import { ImportDialog } from "./components/ImportDialog";
import { saveTo } from "./lib/locations";
import { VariantBar } from "./components/VariantBar";
import { cornerRadiusOf, finishFor, finishOf } from "./lib/finish";
import { foldViews } from "./lib/fold";
import { FoldMockup } from "./components/FoldMockup";
import { shirtExtent } from "./lib/shirt";
import { cardViewFlags, reviveCardView, type CardView } from "./lib/cardView";
import { scaleDoc } from "./lib/scale";
import { pinWrap, packCircles, type PinSize } from "./lib/pins";
import { safe } from "./templates/pins";
import { CodeWizard } from "./components/CodeWizard";
import { CardViewSwitch } from "./components/CardViewSwitch";
import { embeddedSize, loadProject, projectFile, projectFileName, readProjectAny, saveProject } from "./lib/storage";
import { DriveLinkDialog } from "./components/DriveLinkDialog";
import { driveLinksConfigured, parseDriveLink } from "./lib/drive";
import { DriveOpenDialog } from "./components/DriveOpenDialog";
import { SaveDialog } from "./components/SaveDialog";
import { useImageLibrary } from "./hooks/useImageLibrary";
import { ImageContext } from "./components/ImageContext";
import { ImageLibraryDialog } from "./components/ImageLibraryDialog";
import { MatchReviewDialog } from "./components/MatchReviewDialog";
import { defaultImageSource, isWebUrl } from "./lib/images";
import type { Asset } from "./types";
import { Topbar } from "./components/Topbar";
import { Toolbar } from "./components/Toolbar";
import { EditBar } from "./components/EditBar";
import { AlignBar } from "./components/AlignBar";
import { ArrangeBar } from "./components/ArrangeBar";
import { InlineTextEditor } from "./components/InlineTextEditor";
import { LayersPanel } from "./components/LayersPanel";
import { PasteDialog } from "./components/PasteDialog";
import { NewProjectDialog } from "./components/NewProjectDialog";
import { useDrawerGestures } from "./hooks/useDrawerGestures";
import { SheetsDialog } from "./components/SheetsDialog";
import type { SortState } from "./components/columnDrag";
import type { PaletteState } from "./components/Palette";
import { DataPanel } from "./components/DataPanel";
import { DEFAULT_NAME, defaultSheet, docFromProject, mapAllTemplates, projectFromDoc, type Doc } from "./lib/document";
import { adaptSampleDesign, decideIncoming, needsFieldMatching } from "./lib/importFlow";
import { chosenPicturePatch, checkedMessage, dataDrivenPictureItem, pictureItem, referenceItem, savedMessage, savingMessage, webUrlsFor, withPictureOverrides } from "./lib/pictures";
import { newPageId, nextPageName, withBackSide, withoutPage, withPage, withPageName, withPaperSize } from "./lib/pages";
import { moveItems, patchItem, patchItems, removeItems, scaleItems, transformItems } from "./lib/items";
import { useTextEditing } from "./hooks/useTextEditing";
import { fitZoomFor, minZoomFor as libMinZoomFor, pageAtCenter, pagePosition, panForPage, stackGeometry } from "./lib/stack";
import { useStoredState } from "./hooks/useStoredState";
import { useDialogs } from "./hooks/useDialogs";
import { useFieldDrag } from "./hooks/useFieldDrag";
import { useAutosave } from "./hooks/useAutosave";
import { useSettled } from "./hooks/useSettled";
import { useTextAudit } from "./hooks/useTextAudit";
import { useShortcuts } from "./hooks/useShortcuts";
import { usePrint } from "./hooks/usePrint";
import { Inspector } from "./components/inspector/Inspector";
import type { TextSel } from "./components/inspector/types";
import { applyStyle, normalizeRuns, PARA_KEYS, paragraphSpan, stripKeys } from "./lib/runs";
import { RecordBar } from "./components/RecordBar";
import { RecordsDrawer } from "./components/RecordsDrawer";
import { MAX_ZOOM, MIN_ZOOM, Viewport } from "./components/Viewport";
import { TemplateStage } from "./components/TemplateStage";
import { LayoutStage, type InstanceInfo, type InstanceSelection } from "./components/LayoutStage";
import { usePageDesigns } from "./hooks/usePageDesigns";
import { useCards } from "./hooks/useCards";
import { usePictureActions } from "./hooks/usePictureActions";
import { useDataActions } from "./hooks/useDataActions";
import { useDataImport } from "./hooks/useDataImport";
import { useSelectionOps } from "./hooks/useSelectionOps";
import { itemFrame, textFontPx } from "./components/ItemShape";
import { DataTable } from "./components/DataTable";
import { ID, addColumn, blankRow, columnsOf, duplicateRows, isIncluded, keepOneRow, pasteGrid, removeColumn, renameColumn, reorderColumns, setCell, setIncluded, sortRows, toCsv, withIds } from "./lib/records";
import { PrintRun } from "./components/PrintRun";
import { matchedStock } from "./components/StockPicker";
import { buildSequence, defaultPlan, describePlan, perSheetOf, sheetIndexOf } from "./lib/packet";
import { lastTextStyle, rememberTextStyle } from "./lib/textStyle";
import { addCardTo, duplicateCardIn, footprint, gridPlacements, moveCardIn, numberCardIn, numbering, numberingMode, placementsOf, removeCardFrom, renumber, rotateCardIn, templateOfCardIn } from "./lib/placements";
import { bleedLimits, effectiveBleed, gapsFor, maxBleed } from "./lib/bleed";
import { DESIGN } from "./lib/designColors";
import { copiesAsItems } from "./lib/repeater";
import { describePoly, STAR, TRIANGLE, type Poly } from "./lib/polystar";

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const WIDE_QUERY = "(min-width: 851px)";
const freshView = (): View => ({ zoom: 1, pan: { x: 0, y: 0 }, fitted: false });

function App() {
  // ── Document (restored from this browser's last session when available) ──
  const [initial] = useState(() => loadProject());
  // ONE undo history covers every document change: templates, alternate templates, rules, template size, page setup,
  // data, and per-record edits. The pieces below are thin views onto it, so the rest of the editor reads as before.
  const [startDoc] = useState<Doc>(() => docFromProject(initial));
  const doc = useHistory<Doc>(startDoc);
  const D = doc.value;
  /** A setter for one part of the document (accepts a value or an updater), recorded as an undo step. */
  const part = <K extends keyof Doc>(key: K, coalesce?: string) => (update: Doc[K] | ((value: Doc[K]) => Doc[K]), options?: { coalesce?: string }) =>
    doc.set((d) => { const next = typeof update === "function" ? (update as (v: Doc[K]) => Doc[K])(d[key]) : update; return next === d[key] ? d : { ...d, [key]: next }; }, { coalesce: options?.coalesce ?? coalesce });
  const shared = { undo: doc.undo, redo: doc.redo, breakGroup: doc.breakGroup, canUndo: doc.canUndo, canRedo: doc.canRedo };
  const records = D.records;
  const fileName = D.fileName;
  const variants = D.variants, rules = D.rules, template = D.template;
  /** The first page design holds the settings every page shares (record order, how alternating templates count). */
  const mainId = D.pages[0].id, mainSheet = D.sheets[mainId];
  const instanceOverrides = D.overrides;
  const setVariants = part("variants", "variants"), setRules = part("rules", "rules"), setTemplate = part("template", "template");
  const recordHistory = { value: records, set: part("records"), ...shared };
  const [dataSort, setDataSort] = useState<SortState>(null);
  const editRecords = (update: (rows: RecordRow[]) => RecordRow[], coalesce?: string) => recordHistory.set(update, { coalesce });
  const itemsDoc = { value: D.items, set: part("items"), ...shared };
  const overrideDoc = { value: instanceOverrides, set: part("overrides"), ...shared };
  const [docName, setDocName] = useState(initial?.name ?? DEFAULT_NAME);
  const [activeVariant, setActiveVariant] = useState(variants[0].id);
  const variantId = itemsDoc.value[activeVariant] ? activeVariant : variants[0].id; // the template being edited
  const items = itemsDoc.value[variantId] ?? [];
  const itemsRef = useRef(items);
  itemsRef.current = items;
  /** Edits the template being shown, so the rest of the editor keeps working with one plain list of items. */
  const history = {
    set: (update: (list: DesignItem[]) => DesignItem[], options?: { coalesce?: string }) =>
      recMode ? setRecordEdits(update, options) : itemsDoc.set((map) => { const current = map[variantId] ?? []; const next = update(current); return next === current ? map : { ...map, [variantId]: next }; }, options),
    ...shared,
  };
  const [rawRecordIndex, setRecordIndex] = useState(0);
  /** Which sheet of the print run is on screen. The same record can sit on several sheets (a letter, then its back…), so this is kept apart from the record. */
  const [rawSheet, setSheetIndex] = useState(0);
  const fontLibrary = useFontLibrary(initial?.fonts ?? []);

  // ── UI state ────────────────────────────────────────────────────────────
  const welcomeAtStart = shouldWelcome(!!initial);
  const dialogs = useDialogs(welcomeAtStart, welcomeAtStart && isFirstRun());
  const [workspace, setWorkspace] = useState<Workspace>("template");
  const [showData, setShowData] = useState(false);
  /** The Output tab: every sheet that will print, together. */
  const [showOutput, setShowOutput] = useState(false);
  const away = showData || showOutput; // the editor is hidden while the Data or Output tab is showing
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [multiMode, setMultiMode] = useState(false);
  const [panTool, setPanTool] = useState(false);
  /** A ruler guide picked on the canvas, so Delete (or its × button) can remove it. */
  const [selectedGuide, setSelectedGuide] = useState<string | null>(null);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; entries: MenuEntry[] } | null>(null);
  const lastBackgroundClick = useRef(0);
  /** The picture being cropped on the canvas (its edges move while the picture stays put). */
  const [cropId, setCropId] = useState<string | null>(null);
  /** `grab` is where on the chip it was picked up, so it keeps that exact place under the finger as it travels (null for a table cell, which is shown as a small chip at the pointer). */
  /** The existing text object a dragged field would link to if dropped now. */
  // A freshly imported file waiting for the person to confirm how its columns map onto the template.
  const drawers = useDrawerGestures((side, open) => (side === "left" ? setDataOpen(open) : setInspectorOpen(open)));
  const [dataOpen, setDataOpen] = useState(() => window.matchMedia(WIDE_QUERY).matches);
  const [inspectorOpen, setInspectorOpen] = useState(() => window.matchMedia(WIDE_QUERY).matches);
  const [showGrid, setShowGrid] = useState(false);
  const [showRulers, setShowRulers] = useState(true);
  // Tool palettes (edit, align, arrange): floating on the canvas or docked in the toolbar, remembered in this browser.
  const [palettes, storePalettes] = useStoredState<Record<string, PaletteState>>("sheetshow.palettes", {});
  const palette = (id: string): PaletteState => palettes[id] ?? { docked: false };
  const setPalette = (id: string) => (state: PaletteState) => storePalettes({ ...palettes, [id]: state });
  const canDock = window.matchMedia(WIDE_QUERY).matches;
  const [snap, setSnap] = useState(true);
  const [snapOptions, changeSnapOptions] = useStoredState<SnapOptions>("sheetshow.snapOptions", DEFAULT_SNAP_OPTIONS, (stored) => ({ ...DEFAULT_SNAP_OPTIONS, ...(stored as Partial<SnapOptions>) }));
  const [preview, setPreview] = useState(false);
  const printer = usePrinterCalibration();
  const guide = useGuide();
  const [tour, setTour] = useState<TourId | null>(null);
  const [showFieldNames, setShowFieldNames] = useState(false);
  const [instanceMode, setInstanceMode] = useState(false);
  const [instanceSel, setInstanceSel] = useState<InstanceSelection | null>(null);
  const [editingText, setEditingText] = useState<InstanceSelection | null>(null);
  const [auditDialog, setAuditDialog] = useState<null | { itemId?: string | null }>(null);
  const [status, setStatus] = useState<null | { text: string; kind: "info" | "ok" | "warn"; busy?: boolean; detail?: string[] }>(null);

  // Each workspace remembers its own zoom, pan and guides.
  const [views, setViews] = useState<Record<Workspace, View>>({ template: freshView(), layout: freshView() });
  const [guides, setGuides] = useState<Record<Workspace, Guide[]>>({ template: [], layout: [] });
  const view = views[workspace];

  const viewportRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const library = useImageLibrary();
  // Which image dialog is open: inserting from the toolbar, choosing for an item, or reviewing a data-driven picture's matches.
  const [libraryDialog, setLibraryDialog] = useState<null | { kind: "insert"; reference?: boolean } | { kind: "pick"; itemId: string; target: "asset" | "fallback" }>(null);
  const [reviewItemId, setReviewItemId] = useState<string | null>(null);

  // ── Derived ─────────────────────────────────────────────────────────────
  const recordIndex = Math.min(rawRecordIndex, Math.max(0, records.filter(isIncluded).length - 1));
  const fields = useMemo(() => columnsOf(records), [records]);
  // Only records switched on in the Data table are previewed, laid out, counted and printed.
  const activeRecords = useMemo(() => {
    // Designs that are pictures only print a number of copies of the sheet and need no data: that many blank records stand in.
    if (D.copies) return Array.from({ length: D.copies }, (_, i) => ({ [ID]: `copy-${i + 1}` } as RecordRow));
    const included = records.filter(isIncluded);
    return mainSheet.sortField ? sortRows(included, mainSheet.sortField, mainSheet.sortDir ?? 1) : included;
  }, [records, mainSheet.sortField, mainSheet.sortDir, D.copies]);
  const currentRecord = activeRecords[recordIndex] ?? {};
  // ── Sheets: every page that prints, in order. The sheet on screen decides which page design is being edited. ──
  /** How tall each record's card is, for the page designs that flow by content (nothing is worked out when none does). */
  const flowing = Object.values(D.sheets).some((s) => s.flow);
  const flowSizes = useMemo(() => {
    if (!flowing) return undefined;
    return activeRecords.map((record, i) => resolveInstance({ items: D.items, variants, rules, overrides: instanceOverrides, basis: mainSheet.variantBasis ?? "record", template, extent: (item, rec, m) => ({ w: item.w, h: itemFrame(item, rec, m).h / PX_PER_IN }) }, record, i, 0, { recordNumber: i + 1, pageNumber: 1, recordCount: activeRecords.length, pageCount: 1 }).size ?? { w: template.width, h: template.height });
  }, [flowing, activeRecords, D.items, variants, rules, instanceOverrides, template, mainSheet.variantBasis]);
  const seq = useMemo(() => buildSequence(D.plan, D.sheets, D.template.width, D.template.height, activeRecords.length, flowSizes), [D.plan, D.sheets, D.template.width, D.template.height, activeRecords.length, flowSizes]);
  const perSheetFor = (pageId: string) => perSheetOf(D.sheets[pageId] ?? mainSheet, D.template.width, D.template.height);
  const sheetOf = (index: number) => Math.max(0, sheetIndexOf(seq, index, perSheetFor));
  const pageCount = Math.max(1, seq.length);
  const showsRecord = (i: number, K: number) => { const r = seq[K]; return !!r && i >= r.base && i < Math.min(r.limit, r.base + (r.count ?? perSheetFor(r.pageId))); };
  const currentPage = showsRecord(recordIndex, rawSheet) ? rawSheet : sheetOf(recordIndex);
  const activeId = seq[currentPage]?.pageId ?? mainId;
  const sheet = D.sheets[activeId] ?? mainSheet;
  /** Edits one page design (as one undo step; repeated edits to the same thing merge). */
  const setSheetOf = (id: string) => (update: Sheet | ((s: Sheet) => Sheet), options?: { coalesce?: string }) =>
    doc.set((d) => { const cur = d.sheets[id]; if (!cur) return d; const next = typeof update === "function" ? update(cur) : update; return next === cur ? d : { ...d, sheets: { ...d.sheets, [id]: next } }; }, { coalesce: options?.coalesce ?? `sheet:${id}` });
  const setSheet = setSheetOf(activeId);
  const setMainSheet = setSheetOf(mainId);
  const setPlan = part("plan", "plan");
  /** Override mode on the template page: every edit below is kept for the record being previewed, and only that record. */
  const recMode = workspace === "template" && instanceMode;
  const recOverride = recMode ? instanceOverrides[currentRecord[ID]] : undefined;
  /** Looking at the original while overriding: a view only, so the override is not touched. Any key press or leaving override mode ends it. */
  const [peekOriginal, setPeekOriginal] = useState(false);
  const peeking = recMode && peekOriginal;
  useEffect(() => {
    if (!peeking) return;
    const end = () => setPeekOriginal(false);
    window.addEventListener("keydown", end);
    return () => window.removeEventListener("keydown", end);
  }, [peeking]);
  /**
   * Override mode belongs to one record. Moving to another record leaves it (your changes are already kept, there is nothing to save),
   * and a short note says so before it fades.
   */
  const overrideRecord = useRef<{ id: string | undefined; active: boolean }>({ id: undefined, active: false });
  const [exitNote, setExitNote] = useState<string | null>(null);
  useEffect(() => {
    const before = overrideRecord.current, id = currentRecord[ID];
    overrideRecord.current = { id, active: recMode };
    if (before.active && recMode && before.id !== id) {
      setInstanceMode(false); setInstanceSel(null); setEditingText(null); setPeekOriginal(false);
      setExitNote("Back to editing the template · your override is kept");
    }
  });
  useEffect(() => {
    if (!exitNote) return;
    const timer = window.setTimeout(() => setExitNote(null), 3200);
    return () => window.clearTimeout(timer);
  }, [exitNote]);
  const liveItems = useMemo(() => (recMode && !peekOriginal ? applyOverride(items, recOverride) : items), [recMode, peekOriginal, items, recOverride]);
  const selectedItems = useMemo(() => liveItems.filter((item) => selectedIds.includes(item.id)), [liveItems, selectedIds]);
  const selected = selectedItems.length === 1 ? selectedItems[0] : null;
  // The cards on a page come from the grid settings or, on a hand-arranged page, from `sheet.placements`.
  const placements = placementsOf(sheet, template.width, template.height);
  const slots = placements.length;
  const { perSheet } = numbering(placements);
  // Bleed: standard (Avery) sheets always hold it to what the gaps allow; custom ones follow the template's own policy.
  const standardStock = matchedStock(template.width, template.height, sheet);
  // With several page designs the bleed must fit every one that prints, so it is held to the tightest.
  const usedSheets = [...new Set(seq.map((r) => r.pageId))].map((id) => D.sheets[id]).filter(Boolean);
  const bleedHeld = usedSheets.some((s) => !!s.placements) || usedSheets.length > 1; // no "widen the gaps" on hand-arranged or multi-page documents
  const [cardViewPref, setCardView] = useStoredState<CardView>("sheetshow.cardView", "bleed", reviveCardView);
  const bleedIn = effectiveBleed(template, usedSheets, !!standardStock || bleedHeld);
  const bleedMax = maxBleed(usedSheets, template.width, template.height, template.shape === "round");
  const templateFinish = finishOf(template);
  const radiusIn = cornerRadiusOf(template);
  const { view: cardView, showBleed, finish: shownFinish } = cardViewFlags(preview ? cardViewPref : "bleed", templateFinish, bleedIn > 0);
  // A folded piece (a page with a fold) can be previewed as the piece itself: front, inside and back, side by side.
  const foldSteps = D.plan.steps.length ? D.plan.steps.map((st) => st.pageId) : D.pages.map((pg) => pg.id);
  const foldPageId = foldSteps.find((id) => D.sheets[id]?.fold);
  const foldInfo = workspace === "layout" && preview && foldPageId
    ? foldViews(foldSteps.map((id) => D.sheets[id]).filter(Boolean), template.width, template.height, (recordIndex % perSheetFor(foldPageId)) + 1) : null;
  const foldMockup = !!foldInfo && cardViewPref === "finish";
  const bleedLimit = bleedLimits(usedSheets, template.width, template.height, template.shape === "round");
  const changeBleed = (bleed: Project["template"]["bleed"]) => {
    setTemplate((t) => ({ ...t, bleed }));
    if (bleed && !standardStock && !bleedHeld && !bleed.auto && bleed.policy === "grow") setSheet((s) => ({ ...s, ...gapsFor(s, bleed.amount) }));
  };
  const { cardSel, setCardSel, showOrder, setShowOrder, arranging, selectedCard, cardPage, card, editCards, moveCard, numberCard, rotateCard, mirrorCard, cardVariant, addCard, duplicateCard, copyCard, pasteCard, hasCopiedCard, deleteCard, resetToGrid, numberAll, fillSeries, selectCard, dropTemplate } = useCards({
    D, template, sheet, activeId, workspace, instanceMode, away, zoom: view.zoom, seq, activeRecordCount: activeRecords.length,
    setSheetOf, setSheet, setSheetIndex, setRecordIndex, setInstanceMode, setInstanceSel, setInspectorOpen,
  });

  const { goToPage, setPaperSize, addPage, renamePage, deletePage, addBackSide } = usePageDesigns({
    doc, D, sheet, seq, activeRecordCount: activeRecords.length, setSheetIndex, setRecordIndex, setCardSel,
  });
  // "Repeat same record" prints one full sheet per record; "next record" fills each sheet with the following records.
  const overflow = !sheet.tile && placements.some((p) => { const f = footprint(p, template.width, template.height); return p.x + f.w > sheet.pageWidth + 0.005 || p.y + f.h > sheet.pageHeight + 0.005 || p.x < -0.005 || p.y < -0.005; });
  const pagedNav = workspace === "layout"; // in page view the arrows turn pages

  // ── Alternating templates + per-record edits ────────────────────────────
  /** The items one record renders: its template (chosen by the rules) with that record's hand edits applied. */
  const instanceFor = (record: RecordRow, index: number, slot: number, variantOverride?: string): InstanceInfo =>
    resolveInstance({ items: itemsDoc.value, variants, rules, overrides: instanceOverrides, basis: sheet.variantBasis ?? "record", template, extent: (item, rec, m) => ({ w: item.w, h: itemFrame(item, rec, m).h / PX_PER_IN }) }, record, index, slot, metaFor(index), variantOverride);
  const metaFor = (index: number) => ({ recordNumber: index + 1, pageNumber: sheetOf(index) + 1, recordCount: activeRecords.length, pageCount });
  const indexOfRecord = (recordId: string) => activeRecords.findIndex((r) => r[ID] === recordId);

  const updateInstance = (recordId: string, change: (current: InstanceOverride) => InstanceOverride | null, coalesce?: string) =>
    overrideDoc.set((map) => changeOverride(map, recordId, change), { coalesce });
  /** Edits one item on one record's copy. Editing while "off" switches the edits back on. */
  const setInstanceItem = (recordId: string, itemId: string, patch: ItemPatch, coalesce?: string) =>
    updateInstance(recordId, (current) => withItemPatch(current, itemId, patch), coalesce);
  /** The template editor's edits, redirected: work out what changed on each object and keep just that for the current record. */
  function setRecordEdits(update: (list: DesignItem[]) => DesignItem[], options?: { coalesce?: string }) {
    const recordId = currentRecord[ID];
    if (!recordId) return;
    const base = applyOverride(itemsRef.current, instanceOverrides[recordId]);
    const next = update(base);
    if (next === base) return;
    const { patches, structural } = diffToPatches(base, next);
    for (const { id, patch } of patches) setInstanceItem(recordId, id, patch, options?.coalesce);
    if (structural) setStatus({ text: "Override mode changes one record only. To add, delete, group or reorder objects, go back to the template.", kind: "warn" });
  }
  const resetInstance = (recordId: string) => updateInstance(recordId, () => null);

  const instRecord = instanceSel ? activeRecords.find((r) => r[ID] === instanceSel.recordId) : undefined;
  const instIndex = instRecord ? activeRecords.indexOf(instRecord) : -1;
  const instItems = instRecord ? instanceFor(instRecord, instIndex, instIndex % slots).items : [];
  const instItem = instanceSel ? instItems.find((i) => i.id === instanceSel.itemId) : undefined;
  const instOverride = instRecord ? instanceOverrides[instRecord[ID]] : undefined;
  const inLayoutEdit = workspace === "layout" && !!instItem && !away;

  const { computeIssues, allIndices, issues, sheetIssueCount, cardSize, textTrouble, fitNote, warnPopup, setWarnPopup } = useTextAudit({
    activeRecords, instanceFor, metaFor, slots, perSheet, template, auditDialog, items, allItems: itemsDoc.value, instanceOverrides, rules, variants, variantId, sheet, workspace, preview, seq, currentPage, selected,
  });

  // ── View: per-workspace zoom / pan / fit ───────────────────────────────
  // ── Page view: one sheet, or every sheet in a scrolling column or a grid ──
  const [pageView, setPageView] = useState<"single" | "scroll" | "grid">("single");
  const stack = workspace === "layout" && pageView !== "single";
  const geo = stackGeometry(pageView, pageCount, Object.values(D.sheets));
  const stackW = geo.width, stackH = geo.height;
  const panFor = (k: number, zoom: number) => panForPage(geo, k, zoom, pageCount, viewportRef.current?.clientHeight ?? 600);
  /** In a scrolling column or grid: the sheet nearest the middle of the window. */
  const visiblePage = stack ? pageAtCenter(geo, view.pan, view.zoom, pageCount) : currentPage;
  const patchView = useCallback((patch: Partial<View>) => setViews((v) => ({ ...v, [workspace]: { ...v[workspace], ...patch } })), [workspace]);
  // In the preview, a card with rounded or round corners (or a mockup) sits straight on the canvas, with no white sheet behind its corners.
  const clearPaper = preview && workspace === "template" && cardView !== "bleed" && (radiusIn > 0 || template.shape === "round" || templateFinish !== "plain");
  const shirtShown = shownFinish === "shirt";
  /** The template's size as shown now: for a growing template in Preview, this record's own size. */
  const shownSize = useRef({ w: template.width, h: template.height });
  const widthOf = (w: Workspace) => (w === "template" ? shownSize.current.w : stack ? stackW : sheet.pageWidth);
  const heightOf = (w: Workspace) => (w === "template" ? shownSize.current.h : stack ? stackH : sheet.pageHeight);

  /** The zoom that shows the whole thing in the window, however big it is. */
  const rawFit = (w: Workspace) => {
    const el = viewportRef.current;
    return fitZoomFor({ w: el?.clientWidth ?? 800, h: el?.clientHeight ?? 600 }, w === "template" && shirtShown ? shirtExtent(widthOf("template"), heightOf("template"), template.shirt) : { w: widthOf(w), h: heightOf(w) }, w === "layout" && pageView === "scroll");
  };
  const minZoomFor = (w: Workspace) => libMinZoomFor(rawFit(w), MIN_ZOOM);
  const minZoom = minZoomFor(workspace);
  const fitZoom = (w: Workspace) => Number(clamp(rawFit(w), minZoomFor(w), MAX_ZOOM).toFixed(3));

  // First visit to a workspace (or after its size changed from a preset): fit and center it.
  useLayoutEffect(() => {
    if (!view.fitted && viewportRef.current) { const zoom = fitZoom(workspace); patchView({ zoom, pan: pageView === "scroll" && stack ? panFor(currentPage, zoom) : { x: 0, y: 0 }, fitted: true }); }
  }, [workspace, view.fitted]);
  // A shirt mockup is much bigger than its card: show all of it.
  useEffect(() => { setViews((v) => ({ ...v, template: { ...v.template, fitted: false } })); }, [shirtShown]);
  // Changing how sheets are shown (or how many there are) refits.
  useEffect(() => { setViews((v) => ({ ...v, layout: { ...v.layout, fitted: false } })); }, [pageView, pageCount, sheet.pageWidth, sheet.pageHeight]); // eslint-disable-line react-hooks/exhaustive-deps

  const setZoom = (zoom: number) => patchView({ zoom: clamp(zoom, minZoom, MAX_ZOOM) });
  /** Zoom to fit and center, always (the percentage's own tap flips between fit and 100%). */
  const fitView = () => {
    const zoom = fitZoom(workspace);
    patchView({ zoom, pan: pageView === "scroll" && stack ? panFor(visiblePage, zoom) : { x: 0, y: 0 }, fitted: true });
  };
  const toggleZoomPreset = () => {
    const fit = fitZoom(workspace);
    const zoom = Math.abs(view.zoom - fit) < 0.02 ? 1 : fit;
    patchView({ zoom, pan: pageView === "scroll" && stack ? panFor(visiblePage, zoom) : { x: 0, y: 0 } });
  };

  const switchWorkspace = (next: Workspace) => {
    setWorkspace(next);
    setSelectedIds([]);
    setInstanceSel(null);
    setEditingText(null);
    setPreview(false);
  };

  // ── Alternating template management ─────────────────────────────────────
  const addVariant = () => {
    const id = uid();
    const name = `Template ${String.fromCharCode(65 + variants.length)}`;
    // One undo step: the copy (same item ids, so hand edits carry over) and the new entry in the list.
    doc.set((d) => ({ ...d, items: { ...d.items, [id]: (d.items[variantId] ?? []).map((item) => ({ ...item })) }, variants: [...d.variants, { id, name }] }));
    setActiveVariant(id);
    setSelectedIds([]);
  };
  const deleteVariant = async (id: string) => {
    if (variants.length < 2 || !(await askConfirm({ title: "Delete this template?", message: "Records that used it will fall back to the first template.", confirmLabel: "Delete", danger: true }))) return;
    doc.set((d) => { const { [id]: _gone, ...items } = d.items; return { ...d, items, variants: d.variants.filter((v) => v.id !== id), rules: d.rules.filter((r) => r.variantId !== id) }; });
    if (variantId === id) setActiveVariant(variants.find((v) => v.id !== id)!.id);
    setSelectedIds([]);
  };

  // ── Items ───────────────────────────────────────────────────────────────
  const updateItem = useCallback((id: string, patch: Partial<DesignItem>, coalesce?: string) => {
    if (!recMode && itemsRef.current.find((i) => i.id === id)?.type === "text") rememberTextStyle(patch); // the next text object starts like this one
    return history.set((list) => patchItem(list, id, patch), { coalesce });
  }, [history.set]);

  const addItem = (item: DesignItem) => {
    history.set((list) => [...list, item]);
    setSelectedIds([item.id]);
    setWorkspace("template");
    setPreview(false);
  };
  const addItems = (added: DesignItem[]) => {
    history.set((list) => [...list, ...added]);
    setSelectedIds(added.map((item) => item.id));
  };

  const addText = (field?: string, x = 0.5, y = 0.5) =>
    addItem({ id: uid(), type: "text", x, y, w: 2.5, h: 0.28, text: field ? fieldDisplayName(field) : "Your text", field, fontSize: 12, color: DESIGN.ink, weight: 500, ...lastTextStyle(), visible: true });

  /** Text with a white background, a thin frame and some padding: a ready-made box for notes and labels. */
  /** A circle is a square box with fully round corners: Circle and Square corners under Appearance switch it back and forth. */
  const addCircle = () => addItem({ id: uid(), type: "rect", x: 0.5, y: 0.4, w: 1, h: 1, fill: DESIGN.fill, stroke: DESIGN.stroke, radius: 50, radiusUnit: "pct", visible: true });
  const [codeWizardId, setCodeWizardId] = useState<string | null>(null);
  const addCode = () => { const id = uid(); addItem({ id, type: "code", x: 0.5, y: 0.4, w: 1, h: 1, code: { content: { kind: "url", value: "example.com" }, fg: DESIGN.black, bg: DESIGN.white }, name: "QR code", visible: true }); setCodeWizardId(id); };
  /** Text already bent around a circle (a square box), for the rim of a button or badge. */
  const addCurvedText = () => addItem({ id: uid(), type: "text", text: "Curved text", fontSize: 14, color: DESIGN.ink, weight: 600, align: "center", ...lastTextStyle(), ...toCurved({ x: 0.5, y: 0.5, w: 1.6, h: 0.3 }), visible: true });
  const addRepeater = () => { const boxCopy = shapeSource("box", 0.6, 0.6, uid()).map((s) => ({ ...s, fill: DESIGN.fill, stroke: DESIGN.ink, strokeWidth: 1.5 })); addItem({ id: uid(), type: "repeater", x: 0.5, y: 0.2, w: 3, h: 0.6, repeater: { mode: "linear", shape: "objects", place: "even", count: 5, inner: 0, source: boxCopy }, fill: DESIGN.fill, stroke: DESIGN.ink, strokeWidth: 1.5, name: "Repeater", visible: true }); };
  const addBarcode = () => addItem({ id: uid(), type: "code", x: 0.5, y: 1.2, w: 2.2, h: 0.7, code: { symbology: "code128", content: { kind: "text", value: "{{Record number}}" }, showText: true, fg: DESIGN.black, bg: DESIGN.white }, name: "Barcode", visible: true });
  const addLine = () => addItem({ id: uid(), type: "line", x: 0.5, y: 0.9, w: 1.6, h: 0, stroke: DESIGN.ink, strokeWidth: 1.5, visible: true });
  const addPoly = (poly: Poly, w = 1, h = 1) => addItem({ id: uid(), type: "rect", x: 0.5, y: 0.4, w, h, fill: DESIGN.fill, stroke: DESIGN.stroke, poly, name: describePoly(poly), visible: true });
  const addStar = () => addPoly(STAR);
  const addTriangle = () => addPoly(TRIANGLE, 1.1, 1);
  const addShape = () => addItem({ id: uid(), type: "rect", x: 0.35, y: 0.35, w: 1.1, h: 0.65, fill: DESIGN.fill, stroke: DESIGN.stroke, visible: true });

  const moveMany = (updates: { id: string; x: number; y: number }[]) => history.set((list) => moveItems(list, updates), { coalesce: "drag" });
  const updateMany = (ids: string[], patch: Partial<DesignItem>, coalesce?: string) => {
    if (!recMode && items.some((i) => ids.includes(i.id) && i.type === "text")) rememberTextStyle(patch);
    return history.set((list) => patchItems(list, ids, patch), coalesce ? { coalesce } : undefined);
  };
  const scaleGroup = (updates: { id: string; x: number; y: number; w: number; h: number; fontSize?: number }[]) => history.set((list) => scaleItems(list, updates), { coalesce: "scale-group" });

  const resizeItem = (id: string, box: { x: number; y: number; w: number; h: number }) => updateItem(id, box, `resize:${id}`);
  const rotateItem = (id: string, rotation: number) => updateItem(id, { rotation }, `rotate:${id}`);

  // ── Editing a text object in place ──
  const { inlineEdit, setInlineEdit, textSel, setTextSel, styleChars, setTextAndRuns, startInlineEdit, finishInlineEdit } = useTextEditing({
    items: liveItems, selectedIds, knownFields: [...fields, ...specialFields.map((f) => f.key)], onTemplate: workspace === "template", updateItem,
  });
  const bindField = (field: string) => {
    if (justDragged.current) return;
    if (selected?.type === "text") updateItem(selected.id, { field, text: fieldDisplayName(field) });
    else addText(field);
    if (!window.matchMedia(WIDE_QUERY).matches) setDataOpen(false); // overlay drawer: reveal the result
  };

  const { pendingImport, setPendingImport, adoptData, replaceWithImport, combineImport, importRecords, importData } = useDataImport({
    doc, recordHistory, records, items, setRecordIndex, closeSourceDialogs: () => { dialogs.set("paste", false); dialogs.set("sheets", false); },
  });

  const { insertPicture, insertDataDriven, choosePicture, setOverrides, imageTools } = usePictureActions({
    library, libraryDialog, setLibraryDialog, setReviewItemId, setStatus, template, items, fields, currentRecord, activeRecords, history, addItem, updateItem,
    setSelectedIds, setWorkspace, setPreview, instanceEdit: inLayoutEdit && instRecord ? { recordId: instRecord[ID] } : null, setInstanceItem,
  });

  // ── Template / page setup ───────────────────────────────────────────────
  const applyPreset = (preset: LabelPreset) => {
    // Template size and page layout change together, as a single undo step.
    doc.set((d) => ({ ...d, template: { ...d.template, width: preset.width, height: preset.height, shape: preset.shape === "round" ? "round" : undefined, finish: finishFor(preset), cornerRadius: undefined }, sheets: { ...Object.fromEntries(Object.entries(d.sheets).map(([id, s]) => [id, { ...s, pageWidth: preset.pageWidth ?? 8.5, pageHeight: preset.pageHeight ?? 11 }])), [activeId]: { ...d.sheets[activeId], placements: undefined, pageWidth: preset.pageWidth ?? 8.5, pageHeight: preset.pageHeight ?? 11, columns: preset.columns, rows: preset.rows, gapX: preset.gapX, gapY: preset.gapY, marginX: preset.marginX, marginY: preset.marginY } } }));
    setViews((v) => ({ template: { ...v.template, fitted: false }, layout: { ...v.layout, fitted: false } }));
  };

  // Resizing the template can scale everything on it (the choice is remembered on this device).
  const [scaleWithSize, setScaleWithSizeState] = useState(() => { try { return localStorage.getItem("sheetshow.scaleWithSize") === "1"; } catch { return false; } });
  const setScaleWithSize = (on: boolean) => { setScaleWithSizeState(on); try { localStorage.setItem("sheetshow.scaleWithSize", on ? "1" : "0"); } catch { /* storage unavailable */ } };
  const resizeTemplate = (width: number, height: number) => {
    if (!scaleWithSize || !(width > 0) || !(height > 0)) { setTemplate((t) => ({ ...t, width, height })); return; }
    // The side that changed sets the factor; the other follows so the proportions hold.
    const k = width !== template.width ? width / template.width : height / template.height;
    doc.set((d) => scaleDoc(d, k));
  };
  /** A button pin size: a round template at the face size with its safe area and wrap, and a page packed with as many as fit. Artwork is kept. */
  const applyPin = (size: PinSize) => {
    const m = safe(size);
    doc.set((d) => ({ ...d,
      template: { ...d.template, width: size.face, height: size.face, shape: "round", finish: "button", cornerRadius: undefined, margins: { top: m, right: m, bottom: m, left: m }, bleed: { amount: pinWrap(size), auto: false, policy: "limit" } },
      sheets: { ...Object.fromEntries(Object.entries(d.sheets).map(([id, s]) => [id, { ...s, pageWidth: 8.5, pageHeight: 11 }])), [activeId]: { ...d.sheets[activeId], pageWidth: 8.5, pageHeight: 11, columns: 1, rows: 1, gapX: 0, gapY: 0, marginX: 0.25, marginY: 0.25, repeatMode: "next", cropMarks: false, placements: packCircles(8.5, 11, size) } } }));
    setViews((v) => ({ template: { ...v.template, fitted: false }, layout: { ...v.layout, fitted: false } }));
  };

  // ── Dragging a field from the drawer onto the canvas (mouse, touch long-press, pen) ──
  const dropField = (field: string, clientX: number, clientY: number) => {
    const svg = svgRef.current;
    const element = document.elementFromPoint(clientX, clientY);
    if (workspace !== "template" || !svg || !element?.closest(".viewport")) return;
    const targetId = element.closest("[data-item-id]")?.getAttribute("data-item-id");
    const target = items.find((item) => item.id === targetId);
    if (target?.type === "text") { updateItem(target.id, { field, text: fieldDisplayName(field) }); setSelectedIds([target.id]); return; }
    const rect = svg.getBoundingClientRect();
    const scale = PX_PER_IN * view.zoom;
    addText(field, Number(((clientX - rect.left) / scale).toFixed(2)), Number(((clientY - rect.top) / scale).toFixed(2)));
  };

  const { fieldDrag, dropTargetId, justDragged, startFieldDrag } = useFieldDrag({
    canTarget: (id) => itemsRef.current.find((i) => i.id === id)?.type === "text",
    onDrop: (field, x, y) => { if (field.startsWith("@tpl:")) dropTemplate(field.slice(5), x, y); else dropField(field, x, y); },
    onDropped: () => { if (!window.matchMedia(WIDE_QUERY).matches) { setDataOpen(false); dialogs.set("records", false); } },
  });

  // ── Projects: autosave to this browser, plus save / open as a file ──
  const snapshot = (): Project => projectFromDoc(D, { name: docName, fonts: fontLibrary.fonts });
  const saveState = useAutosave(snapshot);

  const applyProject = async (raw: Project, images?: { asset: Asset; blob: Blob }[]) => {
    const project = upgradeProject(raw);
    if (images) await library.replaceAll(images);
    const next = docFromProject(project);
    doc.reset(next);
    setActiveVariant(next.variants[0].id); setInstanceSel(null); setEditingText(null); setDocName(project.name);
    fontLibrary.restore(project.fonts);
    setSelectedIds([]); setRecordIndex(0); setSheetIndex(0);
    setGuides({ template: [], layout: [] });
    setViews({ template: freshView(), layout: freshView() });
  };
  /** A blank project: an empty design at the chosen size, and a data table with one empty column to start filling in. */
  const createBlankProject = async (size: { width: number; height: number }, sheet: Sheet, name: string) => {
    dialogs.set("newProject", false);
    await library.clear();
    setShowData(false); setWorkspace("template"); setPreview(false);
    await applyProject({ version: 1, name: name.trim() || DEFAULT_NAME, fileName: "data.csv", records: [{ Name: "" }], items: [], template: size, sheet, fonts: [] });
  };
  /** Starts a new project from a gallery template. The image library is kept. */
  const useTemplate = async (project: Project) => {
    const untouched = isPlaceholderData(records) && isPlaceholderDesign(items);
    if (!untouched && !(await askConfirm({ title: `Start from “${project.name}”?`, message: "This replaces your current project (its design, data and page layout).", confirmLabel: "Start from it" }))) return;
    dialogs.set("gallery", false); setShowData(false); setWorkspace("template"); setPreview(false);
    await applyProject(project);
  };
  const openProject = async (file: File) => {
    try { const { project, images } = await readProjectAny(file); await applyProject(project, images); }
    catch (error) { window.alert(error instanceof Error ? error.message : "That project file could not be opened."); }
  };
  /** One .sheetshow file. When the project uses library pictures you choose whether they travel inside it (a larger file). */
  const writeFile = async (options: { pictures: boolean; shrink: boolean }, place = "device") => {
    dialogs.set("save", false);
    try { await saveTo(place, { name: projectFileName(docName), blob: await projectFile(snapshot(), library.assets, library.blobOf, options) }); }
    catch (error) { window.alert(error instanceof Error ? error.message : "The project could not be saved."); }
  };
  /** One tap: the project goes to Google Drive (pictures included, shrunk), replacing the copy saved under the same name before. */
  const saveToDriveNow = async () => { await writeFile({ pictures: library.assets.length > 0, shrink: true }, "google-drive"); };
  const [driveOpen, setDriveOpen] = useState(false);
  // A link like …/SheetShow/?drive=<file or folder id> opens the Drive link window with that address ready; the person confirms before anything is replaced.
  const [linkOpen, setLinkOpen] = useState<string | null>(() => {
    if (!driveLinksConfigured()) return null;
    const id = new URLSearchParams(window.location.search).get("drive");
    return id && parseDriveLink(id) ? id : null;
  });
  useEffect(() => { if (linkOpen !== null && new URLSearchParams(window.location.search).has("drive")) { const u = new URL(window.location.href); u.searchParams.delete("drive"); window.history.replaceState(null, "", u.toString()); } }, [linkOpen]);
  const saveToFile = () => { if (library.assets.length) dialogs.set("save", true); else void writeFile({ pictures: false, shrink: false }); };

  const dataActions = useDataActions({ doc, editRecords, records, fields, items, fileName, setDataSort });

  // ── Page layout: editing one record's copy ──────────────────────────────
  const commitInstanceText = (value: string) => {
    if (editingText) { setInstanceItem(editingText.recordId, editingText.itemId, { field: null, text: value }); setInstanceSel(editingText); }
    setEditingText(null);
  };
  const dropPictureOnSlot = async (recordId: string, itemId: string | null, files: Parameters<typeof library.addFiles>[0]) => {
    const index = indexOfRecord(recordId);
    const list = index >= 0 ? instanceFor(activeRecords[index], index, index % slots).items : [];
    const target = pictureTargetIn(list, itemId);
    if (!target) { setStatus({ text: "Drop the picture onto a picture box.", kind: "warn" }); return; }
    const result = await library.addFiles(files);
    const asset = result.assets[0];
    if (!asset) { setStatus({ text: "That file couldn’t be used as a picture.", kind: "warn", detail: result.skipped.map((s) => `${s.name}: ${s.reason}`).slice(0, 3) }); return; }
    setInstanceItem(recordId, target.id, { assetId: asset.id, assetName: asset.name, imageSource: null, src: null });
    setInstanceSel({ recordId, itemId: target.id });
  };
  /** From the text audit (or a badge): go to that record's sheet with the text selected, ready to fix. */
  const fixOnPage = (recordId: string, itemId: string) => {
    const index = indexOfRecord(recordId);
    if (index < 0) return;
    setAuditDialog(null); setShowData(false); setWorkspace("layout"); setPreview(false); setSelectedIds([]);
    setRecordIndex(index); setInstanceMode(true); setInstanceSel({ recordId, itemId }); setInspectorOpen(true);
  };
  const jumpToInstance = (recordId: string) => {
    const index = indexOfRecord(recordId);
    if (index >= 0) { setRecordIndex(index); setInstanceMode(true); setInstanceSel(null); }
  };
  const editedList = overriddenRecords(instanceOverrides, activeRecords, recordLabel);
  const discardAllOverrides = async () => {
    if (!editedList.length || !(await askConfirm({ title: `Discard the overrides on ${editedList.length} record${editedList.length === 1 ? "" : "s"}?`, message: "Their text, pictures and styles go back to the template.", confirmLabel: "Discard", danger: true }))) return;
    overrideDoc.set(() => ({}));
    setInstanceSel(null);
  };
  const instanceBanner = inLayoutEdit && instRecord && instanceSel ? {
    recordLabel: recordLabel(instRecord),
    onResetInstance: () => { resetInstance(instRecord[ID]); setInstanceSel(null); },
  } : null;

  /** Starts or ends editing a single record's copy. Shown only where it applies: beside a selected variable object, in Properties, and while active. */
  function toggleOverride() { setInstanceMode((v) => !v); setInstanceSel(null); setEditingText(null); setPeekOriginal(false); }
  const overrideAction = workspace === "template" && selected && selectedItems.length === 1 && currentRecord[ID] && (recMode || isVariable(selected)) ? { active: recMode, onToggle: toggleOverride, recordLabel: recordLabel(currentRecord) } : null;

  const recBanner = recMode && selected && currentRecord[ID] ? {
    recordLabel: recordLabel(currentRecord),
    onResetInstance: () => resetInstance(currentRecord[ID]),
    editedCount: overriddenObjectIds(recOverride, items).length,
    onShowOverrides: () => setSelectedIds(overriddenObjectIds(recOverride, items)),
  } : null;

  // ── Records ─────────────────────────────────────────────────────────────
  const stepRecord = (delta: number) => {
    if (pagedNav) {
      const page = clamp((stack ? visiblePage : currentPage) + delta, 0, pageCount - 1);
      setSheetIndex(page);
      setRecordIndex(Math.min(Math.max(0, activeRecords.length - 1), seq[page]?.base ?? 0));
      if (stack) patchView({ pan: panFor(page, view.zoom) });
    }
    else setRecordIndex((index) => clamp(index + delta, 0, Math.max(0, activeRecords.length - 1)));
  };

  // ── Print: mount every sheet, print, then unmount ───────────────────────
  const [helpTopic, setHelpTopic] = useState<string | undefined>();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "?" || e.metaKey || e.ctrlKey || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || t.isContentEditable) return;
      e.preventDefault(); setHelpTopic("shortcuts"); dialogs.set("help", true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const printJob = usePrint(setStatus, docName);
  const printing = printJob.printing, printCalibration = printJob.printCalibration;
  const printCheck = () => ({
    indices: allIndices(), records: activeRecords, itemsFor: (record: RecordRow, index: number) => instanceFor(record, index, index % slots).items, metaFor,
    card: { w: template.width, h: template.height }, resolver: library.resolver,
  });
  /** Print opens the browser's print window; PDF makes a file (saved, or sent to the phone's share sheet) without needing one. */
  const printNow = (asPdf?: boolean) => (asPdf === true ? printJob.savePdf(printCheck()) : printJob.printNow(printCheck()));

  const meta = { recordNumber: recordIndex + 1, pageNumber: currentPage + 1, recordCount: activeRecords.length, pageCount };
  const { deleteSelected, copySelected, cutSelected, pasteItems, duplicateSelected, wholeGroup, canGroup, canUngroup, groupSelected, ungroupSelected, repeatSelected, releaseSelected, copiesToLayersSelected, renameGroup, selectGroupOf, rotateSelectionBy, align, distribute, onMarquee, arrange, reorderLayer, moveIntoRepeater, moveOutOfRepeater, framed, rotateGroup, clipboard } = useSelectionOps({
    history, items, selectedItems, selectedIds, setSelectedIds, setWorkspace, template, currentRecord, meta, addItems,
  });
  const repeatEdit = useContentsEdit({ history, items, setSelectedIds, active: workspace === "template" });
  useEffect(() => {
    if (!repeatEdit.mode) return;
    const onKey = (e: KeyboardEvent) => { const el = e.target as HTMLElement | null; if (e.key === "Escape" && !(el && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable))) repeatEdit.exit(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ── Keyboard shortcuts ──────────────────────────────────────────────────
  useShortcuts({ duplicateCard, copyCard, pasteCard, hasCopiedCard, selectedGuide, deleteGuide: () => { setGuides((g) => ({ ...g, [workspace]: g[workspace].filter((x) => x.id !== selectedGuide) })); setSelectedGuide(null); }, clearGuide: () => setSelectedGuide(null), selectedItems, doc, workspace, away, setInstanceSel, setEditingText, setCardSel, arranging, selectedCard, deleteCard, cardPage, rotateCard, moveCard, items, setSelectedIds, copySelected, cutSelected, clipboard, pasteItems, duplicateSelected, arrange, ungroupSelected, groupSelected, deleteSelected, cropId, setCropId, snap, moveMany });

  // ── Right-click menus (desktop) ───────────────────────────────────────────
  const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";
  const removeGuide = (id: string) => { setGuides((g) => ({ ...g, [workspace]: g[workspace].filter((x) => x.id !== id) })); setSelectedGuide((cur) => (cur === id ? null : cur)); };
  const openMenu = (event: React.MouseEvent, entries: MenuEntry[]) => setCtxMenu({ x: event.clientX, y: event.clientY, entries });
  /** Copies to layers asks first when that would add a lot of layers. */
  const copiesToLayers = async () => {
    const one = selectedItems.length === 1 ? selectedItems[0] : undefined;
    const n = one ? copiesAsItems(one, () => "x").length : 0;
    if (n > 50 && !(await askConfirm({ title: `Make ${n} copies into layers?`, message: "Every copy becomes its own objects in the Layers list. You can undo it.", confirmLabel: "Make layers" }))) return;
    copiesToLayersSelected();
  };
  const itemMenu = (event: React.MouseEvent, item: DesignItem) => {
    // Right-clicking something outside the selection selects it first, as in any editor.
    const picked = selectedIds.includes(item.id) ? selectedIds : (item.groupId ? items.filter((i) => i.groupId === item.groupId).map((i) => i.id) : [item.id]);
    if (picked !== selectedIds) setSelectedIds(picked);
    setSelectedGuide(null);
    const chosen = items.filter((i) => picked.includes(i.id));
    const allLocked = chosen.every((i) => i.locked);
    const single = chosen.length === 1 ? chosen[0] : null;
    const entries: MenuEntry[] = [];
    if (single?.type === "text" && !single.locked) entries.push({ label: "Edit text", icon: <Type size={14} />, onClick: () => startInlineEdit(single.id) });
    if (single?.type === "repeater" && single.repeater?.source?.length) entries.push({ label: "Edit repeater contents", icon: <PencilLine size={14} />, onClick: () => repeatEdit.enterRepeater(single.id) });
    else if (chosen.length && chosen[0].groupId && chosen.every((i) => i.groupId === chosen[0].groupId)) entries.push({ label: "Edit group contents", icon: <PencilLine size={14} />, onClick: () => repeatEdit.enterGroup(chosen[0].groupId!) });
    if (entries.length) entries.push("sep");
    entries.push(
      { label: "Cut", icon: <Scissors size={14} />, hint: `${mod}X`, onClick: cutSelected },
      { label: "Copy", icon: <Copy size={14} />, hint: `${mod}C`, onClick: copySelected },
      { label: "Paste", icon: <ClipboardPaste size={14} />, hint: `${mod}V`, onClick: pasteItems, disabled: !clipboard.length },
      { label: "Duplicate", icon: <CopyPlus size={14} />, hint: `${mod}D`, onClick: duplicateSelected },
      "sep",
      canGroup ? { label: "Group", icon: <GroupIcon size={14} />, hint: `${mod}G`, onClick: groupSelected } : { label: "Ungroup", icon: <Ungroup size={14} />, hint: `${mod}⇧G`, onClick: ungroupSelected, disabled: !canUngroup },
      { label: single?.type === "repeater" ? "Release the repeater" : "Repeat this object", icon: <Repeat size={14} />, onClick: single?.type === "repeater" ? releaseSelected : repeatSelected },
      ...(single?.type === "repeater" && single.repeater?.shape === "objects" ? [{ label: "Copies to layers", icon: <Layers size={14} />, onClick: copiesToLayers }] : []),
      "sep",
      { label: "Bring to front", icon: <ArrowUpToLine size={14} />, hint: `${mod}⇧]`, onClick: () => arrange("front") },
      { label: "Bring forward", icon: <ArrowUp size={14} />, hint: `${mod}]`, onClick: () => arrange("up") },
      { label: "Send backward", icon: <ArrowDown size={14} />, hint: `${mod}[`, onClick: () => arrange("down") },
      { label: "Send to back", icon: <ArrowDownToLine size={14} />, hint: `${mod}⇧[`, onClick: () => arrange("back") },
      "sep",
      { label: allLocked ? "Unlock" : "Lock", icon: allLocked ? <Unlock size={14} /> : <Lock size={14} />, onClick: () => updateMany(picked, { locked: !allLocked }) },
      { label: "Delete", icon: <Trash2 size={14} />, hint: "Del", onClick: deleteSelected, danger: true },
    );
    event.preventDefault();
    openMenu(event, entries);
  };
  const canvasMenu = (event: React.MouseEvent, target: { kind: "guide"; id: string } | { kind: "canvas" }) => {
    if (target.kind === "guide") {
      openMenu(event, [
        { label: "Delete guide", icon: <Trash2 size={14} />, hint: "Del", onClick: () => removeGuide(target.id), danger: true },
        { label: "Delete all guides", icon: <Trash2 size={14} />, onClick: () => { setGuides((g) => ({ ...g, [workspace]: [] })); setSelectedGuide(null); }, disabled: guides[workspace].length < 2 },
      ]);
      return;
    }
    if (workspace !== "template") { openMenu(event, [{ label: "Fit to window", icon: <Maximize size={14} />, onClick: fitView }]); return; }
    openMenu(event, [
      { label: "Paste", icon: <ClipboardPaste size={14} />, hint: `${mod}V`, onClick: pasteItems, disabled: !clipboard.length },
      { label: "Select all", icon: <BoxSelect size={14} />, hint: `${mod}A`, onClick: () => setSelectedIds(items.filter((i) => i.visible !== false).map((i) => i.id)) },
      "sep",
      { label: "Undo", icon: <Undo2 size={14} />, hint: `${mod}Z`, onClick: history.undo, disabled: !history.canUndo },
      { label: "Redo", icon: <Redo2 size={14} />, hint: `${mod}⇧Z`, onClick: history.redo, disabled: !history.canRedo },
      "sep",
      { label: "Fit to window", icon: <Maximize size={14} />, onClick: fitView },
      { label: showRulers ? "Hide rulers" : "Show rulers", onClick: () => setShowRulers((v) => !v) },
      { label: "Clear all guides", onClick: () => { setGuides((g) => ({ ...g, [workspace]: [] })); setSelectedGuide(null); }, disabled: !guides[workspace].length },
    ]);
  };

  // ── Render ──────────────────────────────────────────────────────────────
  /** The template as the previewed record sees it: conditional rules applied, rule-hidden objects kept (faded) so they stay selectable. */
  // A template that stacks or grows is shown flowed for this record in Preview; in design view it stays as designed (with its edges marked).
  const flows = workspace === "template" && preview && (!!template.grow || liveItems.some((i) => i.stack));
  const fitted = flows ? fitTemplate(applyConditions(liveItems, currentRecord, meta, false), template, { record: currentRecord, meta, extent: (item) => ({ w: item.w, h: itemFrame(item, currentRecord, meta).h / PX_PER_IN }) }, liveItems) : null;
  const displayItems = fitted ? fitted.items : applyConditions(liveItems, currentRecord, meta, !preview);
  shownSize.current = { w: fitted?.width ?? template.width, h: fitted?.height ?? template.height };
  const toolDefs = workspace === "template" ? [
    { id: "edit", always: true, node: (
      <EditBar canGroup={canGroup} canUngroup={canUngroup} onGroup={groupSelected} onUngroup={ungroupSelected}
        hasSelection={selectedItems.length > 0} canPaste={clipboard.length > 0} canUndo={history.canUndo} canRedo={history.canRedo}
        onUndo={history.undo} onRedo={history.redo} onDelete={deleteSelected} onCut={cutSelected} onCopy={copySelected} onPaste={pasteItems}
        palette={palette("edit")} onPalette={setPalette("edit")} canDock={canDock} />) },
    { id: "align", always: false, node: <AlignBar units={unitsOf(items, selectedIds).length} onAlign={align} onDistribute={distribute} palette={palette("align")} onPalette={setPalette("align")} canDock={canDock} /> },
    { id: "arrange", always: false, node: <ArrangeBar onArrange={arrange} palette={palette("arrange")} onPalette={setPalette("arrange")} canDock={canDock} /> },
  ] : [];
  const dockedNow = (id: string) => palette(id).docked && canDock;
  // Floating palettes show when there is something to act on; docked ones stay put in the toolbar.
  const templateTools = {
    floating: toolDefs.filter((t) => !dockedNow(t.id) && (t.always || selectedItems.length > 0)).map((t) => <Fragment key={t.id}>{t.node}</Fragment>),
    docked: toolDefs.filter((t) => dockedNow(t.id)).map((t) => <Fragment key={t.id}>{t.node}</Fragment>),
  };
  const caption = workspace === "template"
    ? { title: variants.length > 1 ? `INDIVIDUAL TEMPLATE · ${variants.find((v) => v.id === variantId)?.name.toUpperCase()}` : "INDIVIDUAL TEMPLATE", detail: `${template.width.toFixed(2)} × ${template.height.toFixed(2)} in` }
    : { title: D.pages.length > 1 ? `PAGE LAYOUT · ${(D.pages.find((p) => p.id === activeId)?.name ?? "").toUpperCase()}` : "PAGE LAYOUT", detail: `${sheet.pageWidth} × ${sheet.pageHeight} in · ${slots} per sheet${printer.x || printer.y ? ` · printer offset ${printer.x >= 0 ? "+" : ""}${printer.x.toFixed(3)}, ${printer.y >= 0 ? "+" : ""}${printer.y.toFixed(3)} in` : ""}` };

  // The first time a tab opens, offer its tour (once; switch tours off, or replay them, in Help).
  const tourPlace: TourId = showData ? "data" : workspace;
  const tourOk = !showOutput;
  const quiet = !dialogs.welcome && !dialogs.help && !tour && !dialogs.newProject && !dialogs.paste && !dialogs.sheets && !dialogs.gallery && !libraryDialog && !auditDialog;
  useEffect(() => {
    if (!guide.tours || guide.tourSeen[tourPlace] || !quiet || !tourOk) return;
    const timer = window.setTimeout(() => setTour(tourPlace), 900);
    return () => window.clearTimeout(timer);
  }, [tourPlace, guide.tours, guide.tourSeen, quiet, tourOk]);
  // Cropping ends when something else is picked or the tab changes.
  useEffect(() => { if (cropId && (selectedIds.length !== 1 || selectedIds[0] !== cropId || workspace !== "template" || away)) setCropId(null); }, [cropId, selectedIds, workspace, away]);
  /** Output tab: open one sheet in the page layout. */
  const openSheet = (K: number) => {
    setShowOutput(false); setShowData(false); switchWorkspace("layout");
    setSheetIndex(K); setRecordIndex(Math.min(seq[K]?.base ?? 0, Math.max(0, activeRecords.length - 1)));
  };
  const outputIssues = useMemo(() => (showOutput ? computeIssues(activeRecords.map((_, i) => i)).length : 0), [showOutput, itemsDoc.value, instanceOverrides, activeRecords, rules, variants, D.sheets, template]); // eslint-disable-line react-hooks/exhaustive-deps
  /** One sheet of the print run: its own page design, showing the records its place in the plan gives it. */
  const renderSheet = (K: number) => {
    const ref = seq[K] ?? { pageId: mainId, base: 0, limit: 0, group: 0 };
    return (
      <LayoutStage bleed={bleedIn} showBleed={showBleed} finish={shownFinish} radius={cardView === "bleed" ? 0 : radiusIn} pageId={ref.pageId} base={ref.base} limit={ref.limit} tile={ref.tile} flow={ref.flow} arrange={arranging} selectedCard={cardSel?.page === ref.pageId ? cardSel.id : null} onSelectCard={(id) => selectCard(ref.pageId, id, K)} onMoveCard={(id, x, y) => moveCard(ref.pageId, id, x, y)} onNumberCard={(id, n) => numberCard(ref.pageId, id, n)} onRotateCard={(id) => rotateCard(ref.pageId, id, "next")} onCardDragEnd={doc.breakGroup} showOrder={showOrder}
                    sheet={D.sheets[ref.pageId] ?? sheet} templateWidth={template.width} templateHeight={template.height} records={activeRecords} instanceFor={instanceFor}
                    pageNumber={K + 1} pageCount={pageCount} showGrid={showGrid} preview={preview}
                    offset={printer} edit={instanceMode} zoom={view.zoom} selected={instanceSel} editing={editingText}
                    onSelect={(sel) => { setInstanceSel(sel); setEditingText(null); if (sel) setInspectorOpen(true); }}
                    onStartEdit={(sel) => { const item = instanceFor(activeRecords[indexOfRecord(sel.recordId)], indexOfRecord(sel.recordId), 0).items.find((i) => i.id === sel.itemId); if (item?.type === "text") { setInstanceSel(sel); setEditingText(sel); } else if (item?.type === "image") { setInstanceSel(sel); setLibraryDialog({ kind: "pick", itemId: sel.itemId, target: "asset" }); } }}
                    onCommitText={commitInstanceText} onCancelEdit={() => setEditingText(null)}
                    onDropFiles={dropPictureOnSlot} onResetInstance={(id) => { resetInstance(id); if (instanceSel?.recordId === id) setInstanceSel(null); }}
                  />
    );
  };

  return (
    <ImageContext.Provider value={{ resolver: library.resolver, urlFor: library.urlFor }}>
    <CardShapeContext.Provider value={template.shape}>
    <div className="app-shell">
      <ConfirmHost />
      {ctxMenu && <ContextMenu x={ctxMenu.x} y={ctxMenu.y} entries={ctxMenu.entries} onClose={() => setCtxMenu(null)} />}
      <Topbar workspace={showOutput ? "output" : showData ? "data" : workspace} onWorkspace={(tab) => { if (tab === "data") { setShowData(true); setShowOutput(false); setSelectedIds([]); } else if (tab === "output") { setShowOutput(true); setShowData(false); setSelectedIds([]); } else { setShowData(false); setShowOutput(false); switchWorkspace(tab); } }} onPrint={printNow} onHelp={() => dialogs.set("help", true)} name={docName} onName={setDocName} saveState={saveState} onNew={() => dialogs.set("newProject", true)} onGallery={() => dialogs.set("gallery", true)} onOpen={openProject} onSave={saveToFile} onSaveDrive={saveToDriveNow} onOpenDrive={() => setDriveOpen(true)} onOpenLink={() => setLinkOpen("")} />

      {showData && (
        <main className="workspace">
          <DataTable
            rows={records} columns={fields} fileName={fileName}
            canUndo={recordHistory.canUndo} canRedo={recordHistory.canRedo} onUndo={recordHistory.undo} onRedo={recordHistory.redo}
            onImport={importData} onPasteData={() => dialogs.set("paste", true)} onGoogleSheet={() => dialogs.set("sheets", true)} sort={dataSort} {...dataActions}
          />
        </main>
      )}

      {showOutput && (
        <main className="workspace">
          <OutputView seq={seq} sheets={D.sheets} pages={D.pages} plan={D.plan} records={activeRecords} templateWidth={template.width} templateHeight={template.height} bleed={bleedIn}
            instanceFor={instanceFor} textIssues={outputIssues} onReviewText={() => setAuditDialog({ itemId: null })} onOpen={openSheet} onPrint={printNow} />
        </main>
      )}
      <main className="workspace" hidden={away}>
        <Toolbar
          workspace={workspace}
          showGrid={showGrid} onGrid={() => setShowGrid((v) => !v)}
          showRulers={showRulers} onRulers={() => setShowRulers((v) => !v)}
          snap={snap} onSnap={() => setSnap((v) => !v)} snapOptions={snapOptions} onSnapOptions={changeSnapOptions}
          preview={preview} onPreview={() => setPreview((v) => !v)}
          multi={multiMode} onMulti={() => setMultiMode((v) => !v)} pan={panTool} onPan={() => setPanTool((v) => !v)}
          zoom={view.zoom} minZoom={minZoom} onZoom={setZoom} onZoomPreset={toggleZoomPreset} onFit={fitView}
          showOrder={showOrder} onShowOrder={() => setShowOrder((v) => !v)} onAddCard={() => addCard()} onAddText={() => addText()} onAddShape={addShape} onAddCircle={addCircle} onAddLine={addLine} onAddStar={addStar} onAddTriangle={addTriangle} onAddCode={addCode} onAddRepeater={addRepeater} onAddCurvedText={addCurvedText} onAddBarcode={addBarcode} onAddImage={() => setLibraryDialog({ kind: "insert" })} onAddReference={() => setLibraryDialog({ kind: "insert", reference: true })} docked={templateTools.docked} pageView={pageView} onPageView={setPageView} pageCount={pageCount}
        />

        <div className={`content-frame${showRulers && !stack && !(preview && workspace === "template") ? " rulers-on" : ""}${dataOpen ? " data-open" : ""}${inspectorOpen ? " inspector-open" : ""}${drawers.live ? " drawer-live" : ""}`} style={drawers.vars}>
          <div className={`drawer-slot left${dataOpen ? " open" : ""}`} {...({ inert: dataOpen ? undefined : "" } as Record<string, unknown>)}>
            <DataPanel chrome={{ header: (e) => drawers.start("left", e, "swipe", 10), consumeSwipe: drawers.consumeSwipe }} onPasteData={() => dialogs.set("paste", true)} onGoogleSheet={() => dialogs.set("sheets", true)} fileName={fileName} fields={fields} recordCount={activeRecords.length} totalRecords={records.length} hasTextSelected={selected?.type === "text"} onImport={importData} onField={bindField} onFieldPointerDown={startFieldDrag} workspace={workspace} templates={variants.map((v, i) => ({ id: v.id, name: v.name, letter: String.fromCharCode(65 + i), count: placements.filter((c) => (c.variantId ?? "") === v.id).length }))} onAddTemplate={(id) => addCard(id)} cardCount={slots} perSheet={perSheet} dragging={!!fieldDrag} onClose={() => setDataOpen(false)}
              layerCount={(inLayoutEdit ? instItems : liveItems).length}
              layers={<LayersPanel items={inLayoutEdit ? instItems : liveItems} selectedItems={inLayoutEdit && instItem ? [instItem] : workspace === "layout" ? [] : selectedItems} flat={!!instanceBanner}
                onSelect={(ids) => (inLayoutEdit && instanceSel ? setInstanceSel({ recordId: instanceSel.recordId, itemId: ids[0] }) : setSelectedIds(ids))}
                onUpdate={inLayoutEdit && instRecord ? (id, patch) => setInstanceItem(instRecord[ID], id, toItemPatch(patch)) : updateItem}
                onUpdateMany={updateMany} onReorder={reorderLayer} onIntoRepeater={moveIntoRepeater} onOutOfRepeater={moveOutOfRepeater} onRenameGroup={renameGroup} multi={multiMode} onItemContextMenu={itemMenu} onEditRepeater={repeatEdit.enterRepeater} />} />
          </div>

          <div className="editor-content">
            <div className={peeking ? "canvas-frame peeking" : "canvas-frame"}>
              {repeatEdit.mode && workspace === "template" && <div className="override-chip contents-chip" role="status">{repeatEdit.mode === "repeater" ? "Editing repeater contents" : "Editing group contents"} <button type="button" onClick={repeatEdit.exit}>Done</button></div>}
              {cropId && workspace === "template" && <div className="override-chip crop-chip" role="status">Cropping · drag an edge to trim, drag the picture to slide it <button type="button" onClick={() => setCropId(null)}>Done</button></div>}
              {exitNote && !recMode && <div className="override-chip exit-note" role="status"><LayoutTemplate size={13} /> {exitNote}</div>}
              {recMode && currentRecord[ID] && <div className="override-chip" role="status"><PencilLine size={13} /> <strong>{peeking ? "Previewing the original" : "Override mode"}</strong> <span className="chip-note">{peeking ? "view only" : "this record only"}</span> <button type="button" onClick={toggleOverride} title="Leave override mode and go back to editing the template. Your changes to this record are kept.">Exit</button></div>}
              {workspace === "layout" && instanceMode && <div className="override-chip" role="status"><PencilLine size={13} /> Overriding a record · click anything on a sheet <button type="button" onClick={toggleOverride}>Done</button></div>}
              {preview && (workspace === "template" || workspace === "layout") && (
                <button type="button" className="preview-jump" onClick={() => { const to = workspace === "template" ? "layout" : "template"; switchWorkspace(to); setPreview(true); }}
                  title={workspace === "template" ? "Preview on page: see this template on the printed sheet" : "Preview template: see one card full size"} aria-label={workspace === "template" ? "Preview on page" : "Preview template"}>
                  <Eye size={14} />
                  {workspace === "template"
                    ? <svg viewBox="0 0 32 40" aria-hidden="true"><rect x="2" y="1.5" width="28" height="37" rx="1.5" /><rect x="6" y="6" width="9" height="6" /><rect x="17" y="6" width="9" height="6" /><rect x="6" y="15" width="9" height="6" /><rect x="17" y="15" width="9" height="6" /><rect x="6" y="24" width="9" height="6" /><rect x="17" y="24" width="9" height="6" /></svg>
                    : <svg viewBox="0 0 48 32" aria-hidden="true"><rect x="2.5" y="2.5" width="43" height="27" rx="2.5" /><path d="M9 2.5v5M39 2.5v5M9 24.5v5M39 24.5v5M2.5 10h5M2.5 22h5M40.5 10h5M40.5 22h5" /></svg>}
                  <span className="preview-jump-text">{workspace === "template" ? "Preview on page" : "Preview template"}</span>
                </button>
              )}
              {(bleedIn > 0 || templateFinish !== "plain" || !!foldInfo) && preview && <CardViewSwitch value={foldMockup ? "finish" : cardView} finish={templateFinish} folded={!!foldInfo} onChange={setCardView} />}
              {foldMockup && foldInfo && <FoldMockup fold={foldInfo.fold} views={foldInfo.views} record={currentRecord} index={recordIndex} meta={meta} width={template.width} height={template.height} instanceFor={instanceFor} finish={templateFinish} radius={radiusIn} />}
              <Viewport
                containerRef={viewportRef}
                minZoom={minZoom}
                view={view}
                onView={patchView}
                widthIn={widthOf(workspace)}
                heightIn={heightOf(workspace)}
                showRulers={showRulers && !stack && !(preview && workspace === "template")}
                bleedIn={workspace === "template" ? bleedIn : 0}
                guides={stack ? [] : guides[workspace]} selectedGuide={selectedGuide} onSelectGuide={(id) => { setSelectedGuide(id); if (id) setSelectedIds([]); }} onContextMenu={canvasMenu}
                onGuides={(update) => setGuides((g) => ({ ...g, [workspace]: update(g[workspace]) }))}
                onRulerDoubleClick={() => { setSelectedIds([]); setInspectorOpen(true); }}
                onBackgroundClick={() => {
                  // A double-click on empty canvas (or on anything out of reach) leaves the group or repeater being edited.
                  const now = Date.now();
                  if (repeatEdit.mode && now - lastBackgroundClick.current < 400) { repeatEdit.exit(); lastBackgroundClick.current = 0; return; }
                  lastBackgroundClick.current = now;
                  setSelectedIds([]); setInstanceSel(null); setCardSel(null); setSelectedGuide(null);
                }}
                marqueeMode={multiMode && workspace === "template"} panTool={panTool}
                onMarquee={workspace === "template" ? onMarquee : undefined}
                paperClassName={`${preview && workspace === "layout" ? "preview" : ""}${stack || clearPaper ? " stack" : ""}${workspace === "template" && template.shape === "round" ? " round" : ""}`}
              >
                {workspace === "template" ? (
                  <TemplateStage onItemContextMenu={itemMenu} showBleed={showBleed} finish={shownFinish} material={template.material} shirt={template.shirt} glossy={preview && !!template.glossy && shownFinish !== "shirt" && !showBleed} radius={cardView === "bleed" ? 0 : radiusIn}
                    items={inlineEdit ? displayItems.map((i) => (i.id === inlineEdit.id ? { ...i, text: "", field: undefined } : i)) : displayItems} record={currentRecord} meta={meta} width={shownSize.current.w} height={shownSize.current.h} grow={template.grow} zoom={view.zoom}
                    selectedIds={selectedIds} override={{ active: recMode, peek: peeking, onToggle: toggleOverride, onPeek: setPeekOriginal }} showGrid={showGrid} snap={snap} snapOptions={snapOptions} dropTargetId={dropTargetId} margins={template.margins} bleed={bleedIn} warnings={textTrouble.byItem} onWarning={(id, x, y) => setWarnPopup({ itemId: id, x, y })} guides={guides.template} multi={multiMode} preview={preview} rawFields={showFieldNames && !preview} svgRef={svgRef}
                    cropId={cropId} onCrop={(id, patch) => updateItem(id, patch, `crop:${id}`)} onSelect={setSelectedIds} onMove={moveMany} onResize={resizeItem} onRotate={rotateItem} onRotateGroup={rotateGroup} onScaleGroup={scaleGroup} onDragEnd={history.breakGroup} onEditText={startInlineEdit} onEditRepeater={repeatEdit.enterRepeater} underlay={repeatEdit.ghost} isolate={repeatEdit.memberIds} isolateTogether={repeatEdit.mode === "repeater"} onEditGroup={repeatEdit.enterGroup} isolateUnit={repeatEdit.unitOf} groupBelow={repeatEdit.groupBelow}
                  />
                ) : (
                  stack ? (
                    <div className="page-stack" style={{ width: stackW * PX_PER_IN, height: stackH * PX_PER_IN }}>
                      {Array.from({ length: pageCount }, (_, K) => {
                        const pos = pagePosition(geo, K);
                        const near = pageCount <= 10 || Math.abs(K - visiblePage) <= (pageView === "grid" ? geo.cols * 2 : 2);
                        return (
                          <div key={K} className="stack-sheet" style={{ left: pos.x * PX_PER_IN, top: pos.y * PX_PER_IN }}>
                            {near ? (
                              renderSheet(K)
                            ) : <div className="layout-page placeholder" style={{ width: sheet.pageWidth * PX_PER_IN, height: sheet.pageHeight * PX_PER_IN }}>Sheet {K + 1}</div>}
                            <span className="sheet-label">Sheet {K + 1}{D.pages.length > 1 ? ` · ${D.pages.find((p) => p.id === seq[K]?.pageId)?.name ?? ""}` : ""}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                  renderSheet(currentPage)
                  )
                )}
              </Viewport>

              {workspace === "layout" && (
                <VariantBar label="Pages" activeId={activeId} onPick={goToPage} tabs={D.pages.map((p, i) => ({ id: p.id, label: D.pages.length > 1 ? `${String.fromCharCode(65 + i)} · ${p.name}` : p.name, title: `Show ${p.name}` }))}>
                  <button className="variant-chip" onClick={() => addPage()} title="Add another page template: a letter, the back of a page, a second sheet style" aria-label="Add a page">+<Spark id="add-page" title="Add a page template" text="Make a second layout, like the back of a page or a letter, then choose what prints under What prints." /></button>
                </VariantBar>
              )}
              {workspace === "template" && (
                <VariantBar label="Templates" activeId={variantId} onPick={(id) => { setActiveVariant(id); setSelectedIds([]); }} tabs={variants.map((v, i) => ({ id: v.id, label: variants.length > 1 ? `${String.fromCharCode(65 + i)} · ${v.name}` : v.name, title: `Edit ${v.name}` }))}>
                  <button className="variant-chip" onClick={addVariant} title="Add another template, e.g. to alternate colors between records" aria-label="Add a template">+<Spark id="add-template" title="Alternate templates" text="Add a second design, then set rules for when it applies, like every other record, or if a conference attendee is a presenter." /></button>
                </VariantBar>
              )}
              <div className="canvas-caption"><span>{caption.title}</span><span>{caption.detail}</span></div>

              {templateTools.floating}
              {inlineEdit && workspace === "template" && (() => { const it = items.find((i) => i.id === inlineEdit.id); return it ? <InlineTextEditor item={it} svgRef={svgRef} zoom={view.zoom} draft={inlineEdit.draft} runs={inlineEdit.runs} sel={textSel} onSelect={setTextSel} onChange={(draft, runs) => setInlineEdit({ id: inlineEdit.id, draft, runs })} onCommit={() => finishInlineEdit(true)} onCancel={() => finishInlineEdit(false)} fields={fields} fontPx={textFontPx(it, currentRecord, meta)} /> : null; })()}
            </div>

            <RecordsDrawer
              open={dialogs.records} records={activeRecords} fields={fields} current={recordIndex} excluded={records.length - activeRecords.length}
              onPick={(index) => { setRecordIndex(index); if (stack) patchView({ pan: panFor(sheetOf(index), view.zoom) }); if (!window.matchMedia(WIDE_QUERY).matches) dialogs.set("records", false); }} onClose={() => dialogs.set("records", false)}
              onCellPointerDown={startFieldDrag} justDragged={() => justDragged.current} dragging={!!fieldDrag}
              pageOf={workspace === "layout" ? (index) => sheetOf(index) : undefined} currentPage={currentPage}
              sort={dataSort} onSort={dataActions.onSort} onReorderColumn={dataActions.onReorderColumn}
            />
          </div>

          <div className={`drawer-slot right${inspectorOpen ? " open" : ""}`} {...({ inert: inspectorOpen ? undefined : "" } as Record<string, unknown>)}>
            <Inspector
              chrome={{ header: (e) => drawers.start("right", e, "swipe", 10), consumeSwipe: drawers.consumeSwipe }}
              workspace={workspace}
              items={inLayoutEdit ? instItems : liveItems}
              selectedItems={inLayoutEdit && instItem ? [instItem] : workspace === "layout" ? [] : selectedItems}
              onSelect={(ids) => (inLayoutEdit && instanceSel ? setInstanceSel({ recordId: instanceSel.recordId, itemId: ids[0] }) : setSelectedIds(ids))}
              onUpdate={inLayoutEdit && instRecord ? (id, patch, coalesce) => setInstanceItem(instRecord[ID], id, toItemPatch(patch), coalesce) : updateItem}
              text={{ sel: textSel, onSelect: setTextSel, onChar: styleChars, onText: setTextAndRuns }}
              instance={instanceBanner ?? recBanner} override={overrideAction} onEditCopies={workspace === "layout" && !instanceMode ? toggleOverride : undefined}
              fitNote={inLayoutEdit && instItem?.type === "text" && instRecord ? (() => { const p = textProblem(instItem, instRecord, metaFor(instIndex), cardSize); return p ? { bad: true, text: p.kind === "truncated" ? "This text is being cut off." : p.kind === "outside" ? "This text runs off the card." : "This text spills out of its box." } : { bad: false, text: "This text fits." }; })() : fitNote}
              fontLibrary={fontLibrary} onRotateBy={rotateSelectionBy} imageTools={{ ...imageTools, onCodeSetup: setCodeWizardId }}
              onDuplicate={duplicateSelected} onDelete={deleteSelected} onReorder={reorderLayer}
              groups={{ onEditRepeater: repeatEdit.enterRepeater, wholeGroup, canGroup, onGroup: groupSelected, onUngroup: ungroupSelected, onRepeat: repeatSelected, onRelease: releaseSelected, onCopiesToLayers: copiesToLayers, onRename: renameGroup, onUpdateMany: updateMany, onSelectGroupOf: selectGroupOf }}
              templateWidth={template.width} templateHeight={template.height} templateGrow={template.grow} onTemplateGrow={(grow) => setTemplate((t) => ({ ...t, grow }))} templateRadius={radiusIn} onTemplateRadius={(cornerRadius) => setTemplate((t) => ({ ...t, cornerRadius }))} templateFinish={templateFinish} onTemplateFinish={(finish) => setTemplate((t) => ({ ...t, finish }))} templateGlossy={!!template.glossy} onTemplateGlossy={(glossy) => setTemplate((t) => ({ ...t, glossy: glossy || undefined }))} templateMaterial={template.material} onTemplateMaterial={(material) => setTemplate((t) => ({ ...t, material }))} templateShirt={template.shirt} onTemplateShirt={(shirt) => setTemplate((t) => ({ ...t, shirt }))} onTemplateRound={(round) => setTemplate((t) => (round ? { ...t, shape: "round", height: t.width } : { ...t, shape: undefined }))} onTemplateSize={resizeTemplate} scaleWithSize={scaleWithSize} onScaleWithSize={setScaleWithSize} bleed={template.bleed} bleedInfo={{ max: bleedMax, effective: bleedIn, standard: !!standardStock, custom: bleedHeld, edgeLimited: bleedLimit.edge < bleedLimit.gap }} onBleed={changeBleed} pages={{
                list: D.pages, activeId, plan: D.plan, summary: describePlan(D.plan, (id) => D.pages.find((x) => x.id === id)?.name ?? "Page", seq.length, activeRecords.length), sheetCount: seq.length, perSheet: Object.fromEntries(Object.keys(D.sheets).map((id) => [id, perSheetFor(id)])),
                onActivate: goToPage, onRename: renamePage, onDuplicate: (id) => { addPage({ name: nextPageName(D.pages.map((p) => p.name), D.pages.find((p) => p.id === id)?.name ?? "Page"), from: D.sheets[id] }); }, onBack: addBackSide, onDelete: deletePage,
                onAdd: () => addPage(), onPlan: setPlan,
              }} shared={mainSheet} onShared={(patch) => setMainSheet((s) => ({ ...s, ...patch }))}
              cards={{
                custom: !!sheet.placements, mode: numberingMode(placements), count: slots, perSheet, selected: arranging ? selectedCard : null, templates: variants.map((v) => ({ id: v.id, name: v.name })),
                copies: D.copies, onCopies: (copies) => doc.set((d) => ({ ...d, copies })), onFill: fillSeries, onNumberAll: numberAll, onReset: () => resetToGrid(), onAdd: () => addCard(), onNumber: (n) => selectedCard && numberCard(cardPage, selectedCard.id, n), onTemplate: (id) => selectedCard && cardVariant(cardPage, selectedCard.id, id),
                onPosition: (x, y) => selectedCard && moveCard(cardPage, selectedCard.id, x, y), onDuplicate: () => selectedCard && duplicateCard(cardPage, selectedCard.id), onRotate: (turn) => selectedCard && rotateCard(cardPage, selectedCard.id, turn), onMirror: (m) => selectedCard && mirrorCard(cardPage, selectedCard.id, m), onDelete: () => selectedCard && deleteCard(cardPage, selectedCard.id),
              }} templateMargins={template.margins} onTemplateMargins={(margins) => setTemplate((t) => ({ ...t, margins }))} onPreset={applyPreset} onPin={applyPin}
              sheet={sheet} onSheet={(patch) => ("pageWidth" in patch || "pageHeight" in patch ? setPaperSize(patch.pageWidth ?? sheet.pageWidth, patch.pageHeight ?? sheet.pageHeight) : setSheet((s) => ({ ...s, ...patch })))} pageCount={pageCount} overflow={overflow}
              printer={printer} onCalibrationSheet={printCalibration}
              fields={fields} editedList={editedList} onDiscardAllOverrides={discardAllOverrides} onJumpInstance={jumpToInstance} onResetInstanceById={(id) => { resetInstance(id); if (instanceSel?.recordId === id) setInstanceSel(null); }}
              onAudit={(itemId) => setAuditDialog({ itemId })} auditCount={sheetIssueCount}
              variants={{
                variants, activeId: variantId, rules, fields, records: activeRecords, basis: sheet.variantBasis ?? "record",
                onActivate: (id) => { setActiveVariant(id); setSelectedIds([]); }, onAdd: addVariant,
                onRename: (id, name) => setVariants((list) => list.map((v) => (v.id === id ? { ...v, name } : v))),
                onDelete: deleteVariant, onRules: setRules, onBasis: (variantBasis) => setSheet((sh) => ({ ...sh, variantBasis })),
              }}
              onClose={() => setInspectorOpen(false)}
              crop={{ id: cropId, onToggle: (id) => { setCropId((c) => (c === id ? null : id)); setSelectedIds([id]); } }}
            />
          </div>
          <button className="drawer-toggle left" title="Show the Fields and Layers drawer (your data columns, and every object in the design)" aria-label="Show fields" aria-pressed={dataOpen} onPointerDown={(e) => drawers.start("left", e, "open")} onClick={(e) => { if (e.detail === 0) setDataOpen(true); }}>
                <Braces size={15} /><span>Fields</span>
              </button>
          <button className="drawer-toggle right" title="Show the Properties drawer (settings, layers)" aria-label="Show properties" aria-pressed={inspectorOpen} onPointerDown={(e) => drawers.start("right", e, "open")} onClick={(e) => { if (e.detail === 0) setInspectorOpen(true); }}>
                <SlidersHorizontal size={15} /><span>Properties</span>
              </button>
          <div className="drawer-sliver left" onPointerDown={(e) => drawers.start("left", e, dataOpen ? "resize" : "open")} title={dataOpen ? "Drag to resize the drawer · flick it toward the edge to close" : "Drag to open the Fields and Layers drawer"} aria-hidden><span className="sliver-pill">{dataOpen ? <ChevronLeft size={12} /> : <ChevronRight size={12} />}</span></div>
          <div className="drawer-sliver right" onPointerDown={(e) => drawers.start("right", e, inspectorOpen ? "resize" : "open")} title={inspectorOpen ? "Drag to resize the drawer · flick it toward the edge to close" : "Drag to open the Properties drawer"} aria-hidden><span className="sliver-pill">{inspectorOpen ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}</span></div>
        </div>

        {/* The data preview bar runs the full width of the window, under the drawers as well as the canvas. */}
        <RecordBar
          label={pagedNav ? "Sheet" : "Record"}
          position={pagedNav ? (stack ? visiblePage : currentPage) + 1 : recordIndex + 1}
          total={pagedNav ? pageCount : activeRecords.length}
          preview={fields.map((f) => (currentRecord[f] ?? "").trim()).filter(Boolean).join(" · ")}
          onStep={stepRecord}
          override={workspace === "template" && currentRecord[ID] && (recMode || hasEdits(instanceOverrides[currentRecord[ID]])) ? { editing: recMode, peeking: recMode && peekOriginal } : null}
          drawerOpen={dialogs.records} onToggleDrawer={() => dialogs.set("records", !dialogs.records)}
          showNames={showFieldNames} onToggleNames={workspace === "template" ? () => setShowFieldNames((v) => !v) : undefined}
        />
      </main>

      {libraryDialog && (
        <ImageLibraryDialog
          library={library}
          title={libraryDialog.kind === "insert" ? (libraryDialog.reference ? "Add a reference image" : "Add a picture") : libraryDialog.target === "fallback" ? "Choose a placeholder" : "Choose a picture"}
          onClose={() => setLibraryDialog(null)}
          onPick={(asset) => (libraryDialog.kind === "insert" ? insertPicture(asset) : choosePicture(libraryDialog.itemId, libraryDialog.target, asset))}
          onInsertDataDriven={libraryDialog.kind === "insert" && !libraryDialog.reference ? insertDataDriven : undefined}
        />
      )}
      {reviewItemId && items.find((i) => i.id === reviewItemId) && (
        <MatchReviewDialog item={items.find((i) => i.id === reviewItemId)!} records={activeRecords} library={library} onOverrides={(changes) => setOverrides(reviewItemId, changes)} onClose={() => setReviewItemId(null)} />
      )}

      {codeWizardId && (() => {
        const target = items.find((i) => i.id === codeWizardId);
        if (!target?.code) return null;
        return <CodeWizard initial={target.code} columns={fields} records={activeRecords} hasLogo={!!target.assetId} onCancel={() => setCodeWizardId(null)}
          onDone={(spec) => { const bar = spec.symbology === "code128"; updateItem(target.id, { code: spec, name: bar ? "Barcode" : "QR code", ...(bar && target.w === target.h ? { w: 2.2, h: 0.7 } : {}), ...(!bar && target.w > target.h * 1.3 ? { w: target.h, h: target.h } : {}) }); setCodeWizardId(null); }} />;
      })()}
      {linkOpen !== null && <DriveLinkDialog initial={linkOpen || undefined} onCancel={() => setLinkOpen(null)} onOpen={(file) => { setLinkOpen(null); void openProject(file); }} />}
      {driveOpen && <DriveOpenDialog onCancel={() => setDriveOpen(false)} onOpen={(file) => { setDriveOpen(false); void openProject(file); }} />}
      {dialogs.save && <SaveDialog pictureCount={library.assets.length} size={embeddedSize(library.assets, library.blobOf)} fileName={projectFileName(docName)} onSave={writeFile} onCancel={() => dialogs.set("save", false)} />}
      {dialogs.gallery && <TemplateGalleryDialog onUse={useTemplate} onClose={() => dialogs.set("gallery", false)} />}
      {dialogs.welcome && <WelcomeDialog onClose={() => dialogs.set("welcome", false)} onGo={(place) => { if (place === "data") { setShowData(true); setSelectedIds([]); } else { setShowData(false); switchWorkspace(place); } }} />}
      {dialogs.help && <HelpDialog topic={helpTopic} onClose={() => { setHelpTopic(undefined); dialogs.set("help", false); }} onReplayWelcome={() => { dialogs.set("help", false); dialogs.set("welcome", true); }} onStartTour={(id) => { dialogs.set("help", false); if (id === "data") { setShowData(true); setSelectedIds([]); } else { setShowData(false); switchWorkspace(id); } window.setTimeout(() => setTour(id), 350); }} />}
      {tour && <TourOverlay key={tour} tour={tour} onClose={() => setTour(null)} />}
      <TapTips />
      {auditDialog && <TextAuditDialog issues={issues} itemId={auditDialog.itemId} onFix={(issue) => fixOnPage(issue.recordId, issue.itemId)} onClose={() => setAuditDialog(null)} />}

      {status && (
        <div className={`toast ${status.kind}`} role="status">
          <div><span>{status.text}</span>{status.detail && <ul>{status.detail.map((d, i) => <li key={i}>{d}</li>)}</ul>}</div>
          {!status.busy && <button onClick={() => setStatus(null)} aria-label="Dismiss">Dismiss</button>}
        </div>
      )}

      {dialogs.newProject && <NewProjectDialog baseSheet={sheet} onCreate={createBlankProject} onCancel={() => dialogs.set("newProject", false)} />}
      {warnPopup && (() => {
        const list = textTrouble.byItem.get(warnPopup.itemId) ?? [];
        const item = items.find((i) => i.id === warnPopup.itemId);
        const WORDS = { truncated: "is cut off", outside: "runs off the card", spill: "spills out of its box" } as const;
        return (
          <>
            <div className="menu-scrim" onClick={() => setWarnPopup(null)} />
            <div className="warn-popup" role="dialog" aria-label="Records that don’t fit" style={{ left: Math.min(warnPopup.x, window.innerWidth - 290), top: Math.min(warnPopup.y + 8, window.innerHeight - 260) }}>
              <strong>{item ? itemLabel(item) : "This text"}: {list.length} record{list.length === 1 ? "" : "s"} won’t fit</strong>
              <ul>{list.slice(0, 6).map((p) => <li key={p.index}><span>Record {p.index + 1}</span> {recordLabel(activeRecords[p.index])} <em>{WORDS[p.kind as keyof typeof WORDS]}</em></li>)}</ul>
              {list.length > 6 && <small>…and {list.length - 6} more</small>}
              <div className="warn-actions">
                <button className="button" onClick={() => { setRecordIndex(list[0].index); setWarnPopup(null); }}>Preview record {list[0].index + 1}</button>
                <button className="button" onClick={() => { setAuditDialog({ itemId: warnPopup.itemId }); setWarnPopup(null); }}>Review all…</button>
              </div>
            </div>
          </>
        );
      })()}
      {dialogs.paste && <PasteDialog onUse={importRecords} onCancel={() => dialogs.set("paste", false)} />}
      {dialogs.sheets && <SheetsDialog onUse={importRecords} onPasteInstead={() => { dialogs.set("sheets", false); dialogs.set("paste", true); }} onCancel={() => dialogs.set("sheets", false)} />}
      {pendingImport?.stage === "choose" && (
        <ImportDialog
          fileName={pendingImport.fileName} incoming={pendingImport.records} existing={records} existingColumns={fields}
          onReplace={replaceWithImport} onCombine={combineImport} onCancel={() => setPendingImport(null)}
        />
      )}
      {pendingImport?.stage === "map" && (
        <MappingDialog
          fileName={pendingImport.fileName} records={pendingImport.records} templateFields={boundFields(items)}
          onApply={(mapping) => adoptData(pendingImport.records, pendingImport.fileName, mapping)}
          onCancel={() => setPendingImport(null)}
        />
      )}

      {fieldDrag && (fieldDrag.grab
        ? (
          <div className={`field-row drag-ghost chip${fieldDrag.field.startsWith("__") ? " special" : ""}`} style={{ left: fieldDrag.x - fieldDrag.grab.dx, top: fieldDrag.y - fieldDrag.grab.dy, width: fieldDrag.grab.w }}>
            <span className="field-type">{fieldDrag.field.startsWith("@tpl:") ? <LayoutTemplate size={12} /> : fieldDrag.field.startsWith("__") ? <Hash size={12} /> : <Type size={12} />}</span>
            <span className="field-name">{fieldDrag.field.startsWith("@tpl:") ? variants.find((v) => v.id === fieldDrag.field.slice(5))?.name ?? "Template" : fieldDisplayName(fieldDrag.field)}</span>
            <span className="field-grip" aria-hidden><GripVertical size={14} /></span>
          </div>
        )
        : <div className="drag-ghost" style={{ left: fieldDrag.x, top: fieldDrag.y }}>{fieldDisplayName(fieldDrag.field)}</div>)}

      {printing && (
        <PrintRun bleed={bleedIn} kind={printing === "calibration" ? "calibration" : "sheets"} offset={printer} sheets={D.sheets} sequence={seq} firstPageId={mainId} records={activeRecords} templateWidth={template.width} templateHeight={template.height} instanceFor={instanceFor} />
      )}
    </div>
    </CardShapeContext.Provider>
    </ImageContext.Provider>
  );
}

export default App;
