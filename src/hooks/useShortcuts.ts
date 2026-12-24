import { useEffect } from "react";
import type { DesignItem, Placement, Workspace } from "../types";
import type { ArrangeMode } from "../lib/groups";

/** What the keyboard shortcuts read and call. The editor passes its current state and actions on every render. */
export type ShortcutContext = {
  doc: { undo: () => void; redo: () => void };
  workspace: Workspace;
  /** The editor is hidden behind the Data or Output tab. */
  away: boolean;
  /** Page layout: cards can be picked and moved. */
  arranging: boolean;
  items: DesignItem[];
  selectedItems: DesignItem[];
  clipboard: DesignItem[];
  selectedCard: Placement | null;
  cardPage: string;
  cropId: string | null;
  snap: boolean;
  setSelectedIds: (ids: string[]) => void;
  setCropId: (id: string | null) => void;
  setInstanceSel: (selection: null) => void;
  setEditingText: (selection: null) => void;
  setCardSel: (selection: null) => void;
  deleteCard: (pageId: string, id: string) => void;
  duplicateCard?: (pageId: string, id: string) => void;
  copyCard?: (pageId: string, id: string) => void;
  pasteCard?: () => void;
  hasCopiedCard?: () => boolean;
  rotateCard: (pageId: string, id: string, turn: number | "next") => void;
  moveCard: (pageId: string, id: string, x: number, y: number) => void;
  copySelected: () => void; cutSelected: () => void; pasteItems: () => void; duplicateSelected: () => void;
  groupSelected: () => void; ungroupSelected: () => void; deleteSelected: () => void;
  arrange: (mode: ArrangeMode) => void;
  /** A ruler guide picked on the canvas: Delete removes it, Escape lets it go. */
  selectedGuide?: string | null;
  deleteGuide?: () => void;
  clearGuide?: () => void;
  moveMany: (updates: { id: string; x: number; y: number }[]) => void;
};

/** Editor keyboard shortcuts: undo/redo, select all, copy/cut/paste, duplicate, arrange, group, delete, nudge. */
export function useShortcuts(c: ShortcutContext) {
  const { selectedItems, doc, workspace, away, setInstanceSel, setEditingText, setCardSel, arranging, selectedCard, deleteCard, cardPage, rotateCard, moveCard, items, setSelectedIds, copySelected, cutSelected, clipboard, pasteItems, duplicateSelected, arrange, ungroupSelected, groupSelected, deleteSelected, cropId, setCropId, snap, moveMany } = c;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (event.target as HTMLElement).isContentEditable) return;
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      const has = selectedItems.length > 0;
      const target = doc; // one history for the whole document
      if (mod && key === "z") { event.preventDefault(); event.shiftKey ? target.redo() : target.undo(); }
      else if (mod && key === "y") { event.preventDefault(); target.redo(); }
      else if (c.selectedGuide && !away && (key === "delete" || key === "backspace")) { event.preventDefault(); c.deleteGuide?.(); }
      else if (c.selectedGuide && !away && key === "escape") { c.clearGuide?.(); }
      else if (workspace === "layout" && !away) {
        if (key === "escape") { setInstanceSel(null); setEditingText(null); setCardSel(null); }
        else if (arranging && mod && key === "d") { event.preventDefault(); if (selectedCard) c.duplicateCard?.(cardPage, selectedCard.id); } // also stops the browser's bookmark shortcut
        else if (arranging && mod && key === "c") { if (selectedCard) { event.preventDefault(); c.copyCard?.(cardPage, selectedCard.id); } }
        else if (arranging && mod && key === "x") { if (selectedCard) { event.preventDefault(); c.copyCard?.(cardPage, selectedCard.id); deleteCard(cardPage, selectedCard.id); } }
        else if (arranging && mod && key === "v") { if (c.hasCopiedCard?.()) { event.preventDefault(); c.pasteCard?.(); } }
        else if (arranging && selectedCard) {
          if (key === "delete" || key === "backspace") { event.preventDefault(); deleteCard(cardPage, selectedCard.id); }
          else if (key === "r" && !mod) { event.preventDefault(); rotateCard(cardPage, selectedCard.id, "next"); }
          else if (key.startsWith("arrow")) {
            event.preventDefault();
            const step = event.shiftKey ? 0.1 : 0.01;
            moveCard(cardPage, selectedCard.id, Number((selectedCard.x + (key === "arrowleft" ? -step : key === "arrowright" ? step : 0)).toFixed(3)), Number((selectedCard.y + (key === "arrowup" ? -step : key === "arrowdown" ? step : 0)).toFixed(3)));
          }
        }
      }
      else if (workspace !== "template" || away) return;
      else if (mod && key === "a") { event.preventDefault(); setSelectedIds(items.filter((i) => i.visible !== false).map((i) => i.id)); }
      else if (mod && key === "c") { if (has) { event.preventDefault(); copySelected(); } }
      else if (mod && key === "x") { if (has) { event.preventDefault(); cutSelected(); } }
      else if (mod && key === "v") { if (clipboard.length) { event.preventDefault(); pasteItems(); } }
      else if (mod && key === "d") { event.preventDefault(); if (has) duplicateSelected(); }
      else if (mod && (event.code === "BracketRight" || event.code === "BracketLeft")) { if (has) { event.preventDefault(); arrange(event.code === "BracketRight" ? (event.shiftKey ? "front" : "up") : (event.shiftKey ? "back" : "down")); } }
      else if (mod && key === "g") { event.preventDefault(); if (event.shiftKey) ungroupSelected(); else groupSelected(); }
      else if (key === "delete" || key === "backspace") { if (has) { event.preventDefault(); deleteSelected(); } }
      else if (key === "escape") { if (cropId) setCropId(null); else setSelectedIds([]); }
      else if (has && key.startsWith("arrow")) {
        event.preventDefault();
        const step = event.shiftKey ? 0.1 : snap ? 0.05 : 0.01;
        const dx = key === "arrowleft" ? -step : key === "arrowright" ? step : 0;
        const dy = key === "arrowup" ? -step : key === "arrowdown" ? step : 0;
        moveMany(selectedItems.filter((i) => !i.locked).map((i) => ({ id: i.id, x: Number((i.x + dx).toFixed(3)), y: Number((i.y + dy).toFixed(3)) })));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
}
