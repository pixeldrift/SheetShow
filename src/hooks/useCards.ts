import { useRef, useState } from "react";
import type { Placement, RecordRow, Sheet } from "../types";
import type { Doc } from "../lib/document";
import { PX_PER_IN, clamp, uid } from "../lib/data";
import { addCardTo, duplicateCardIn, fillWithSeries, gridPlacements, moveCardIn, numberCardIn, placementsOf, removeCardFrom, renumber, mirrorCardIn, rotateCardIn, templateOfCardIn } from "../lib/placements";

export type CardSelection = { page: string; id: string } | null;

type Options = {
  D: Doc;
  template: { width: number; height: number };
  sheet: Sheet;
  activeId: string;
  workspace: string;
  instanceMode: boolean;
  away: boolean;
  zoom: number;
  seq: { base?: number }[];
  activeRecordCount: number;
  setSheetOf: (id: string) => (update: Sheet | ((s: Sheet) => Sheet), options?: { coalesce?: string }) => void;
  setSheet: (update: Sheet | ((s: Sheet) => Sheet)) => void;
  setSheetIndex: (index: number) => void;
  setRecordIndex: (index: number) => void;
  setInstanceMode: (on: boolean) => void;
  setInstanceSel: (sel: null) => void;
  setInspectorOpen: (open: boolean) => void;
};

/** The cards on a page: which one is picked, and adding, moving, numbering, rotating, duplicating and deleting them. */
export function useCards({ D, template, sheet, activeId, workspace, instanceMode, away, zoom, seq, activeRecordCount, setSheetOf, setSheet, setSheetIndex, setRecordIndex, setInstanceMode, setInstanceSel, setInspectorOpen }: Options) {
  const [cardSel, setCardSel] = useState<CardSelection>(null);
  const [showOrder, setShowOrder] = useState(false);
  /** Hand-arranging the page: pick, drag, add and delete cards. (Override mode is the other thing you can do on a sheet.) */
  const arranging = workspace === "layout" && !instanceMode && !away;
  const selectedCard = cardSel ? placementsOf(D.sheets[cardSel.page] ?? sheet, template.width, template.height).find((c) => c.id === cardSel.id) ?? null : null;
  const cardPage = cardSel?.page ?? activeId;
  /** Any change to the cards turns that page into a hand-arranged one (starting from what the grid gave). */
  const editCards = (pageId: string, change: (list: Placement[]) => Placement[], coalesce?: string) =>
    setSheetOf(pageId)((s) => ({ ...s, placements: change(s.placements ?? gridPlacements(s, template.width, template.height)) }), { coalesce: coalesce ? `${pageId}:${coalesce}` : undefined });
  const card = { w: template.width, h: template.height };
  /** Repeat a series of templates across the sheet (optionally the same on every sheet). */
  const fillSeries = (series: { variantId: string; count: number }[], same: boolean) => editCards(activeId, (list) => fillWithSeries(list, series, same));
  const moveCard = (pageId: string, id: string, x: number, y: number) => editCards(pageId, (list) => moveCardIn(list, id, x, y), `card-move:${id}`);
  const numberCard = (pageId: string, id: string, number: number) => editCards(pageId, (list) => numberCardIn(list, id, number), `card-number:${id}`);
  const rotateCard = (pageId: string, id: string, turn: number | "next") => editCards(pageId, (list) => rotateCardIn(list, id, turn, card, D.sheets[pageId] ?? sheet));
  const mirrorCard = (pageId: string, id: string, mirror: boolean) => editCards(pageId, (list) => mirrorCardIn(list, id, mirror));
  const cardVariant = (pageId: string, id: string, variantId: string | undefined) => editCards(pageId, (list) => templateOfCardIn(list, id, variantId));
  const addCard = (variantId?: string, at?: { x: number; y: number }, pageId = activeId) => {
    const id = uid();
    editCards(pageId, (cards) => addCardTo(cards, card, D.sheets[pageId] ?? sheet, id, variantId, at));
    setCardSel({ page: pageId, id }); setInstanceMode(false); setInstanceSel(null); setInspectorOpen(true);
  };
  const duplicateCard = (pageId: string, id: string) => {
    const copy = uid();
    editCards(pageId, (list) => duplicateCardIn(list, id, copy));
    setCardSel({ page: pageId, id: copy });
  };
  /** Copy and paste of a card: the clipboard keeps its template, turn and mirror; pasting puts a new card in the next free spot. */
  const copied = useRef<Placement | null>(null);
  const copyCard = (pageId: string, id: string) => { const from = placementsOf(D.sheets[pageId] ?? sheet, template.width, template.height).find((c) => c.id === id); if (from) copied.current = from; };
  const pasteCard = () => {
    const from = copied.current;
    if (!from) return;
    const id = uid();
    editCards(activeId, (cards) => addCardTo(cards, card, D.sheets[activeId] ?? sheet, id, from.variantId).map((c) => (c.id === id ? { ...c, rotation: from.rotation, mirror: from.mirror } : c)));
    setCardSel({ page: activeId, id });
  };
  const deleteCard = (pageId: string, id: string) => {
    if (placementsOf(D.sheets[pageId] ?? sheet, template.width, template.height).length > 1) { editCards(pageId, (list) => removeCardFrom(list, id)); setCardSel(null); }
  };
  const resetToGrid = (pageId = activeId) => { setSheetOf(pageId)((s) => ({ ...s, placements: undefined })); setCardSel(null); };
  const numberAll = (mode: "same" | "each") => {
    if (sheet.placements) editCards(activeId, (list) => renumber(list, mode));
    else setSheet((s) => ({ ...s, repeatMode: mode === "same" ? "same" : "next" }));
  };
  /** Pick a card. In a stack of sheets this also brings that sheet's page design into the editor. */
  const selectCard = (pageId: string, id: string | null, sheetIdx?: number) => {
    setCardSel(id ? { page: pageId, id } : null);
    if (id && sheetIdx !== undefined) { setSheetIndex(sheetIdx); setRecordIndex(Math.min(seq[sheetIdx]?.base ?? 0, Math.max(0, activeRecordCount - 1))); }
  };
  /** A template dropped from the Templates drawer: place a card where it landed (centered on the pointer). */
  const dropTemplate = (variantId: string, clientX: number, clientY: number) => {
    const el = document.elementsFromPoint(clientX, clientY).find((e) => e.classList.contains("layout-page"));
    if (!el) return;
    const pageId = el.getAttribute("data-page-id") ?? activeId, page = D.sheets[pageId] ?? sheet;
    const rect = el.getBoundingClientRect();
    const scale = PX_PER_IN * zoom;
    const x = clamp((clientX - rect.left) / scale - template.width / 2, 0, Math.max(0, page.pageWidth - template.width));
    const y = clamp((clientY - rect.top) / scale - template.height / 2, 0, Math.max(0, page.pageHeight - template.height));
    addCard(variantId, { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) }, pageId);
  };

  return { cardSel, setCardSel, showOrder, setShowOrder, arranging, selectedCard, cardPage, card, editCards, moveCard, numberCard, rotateCard, mirrorCard, cardVariant, addCard, duplicateCard, copyCard, pasteCard, hasCopiedCard: () => !!copied.current, deleteCard, resetToGrid, numberAll, fillSeries, selectCard, dropTemplate };
}
