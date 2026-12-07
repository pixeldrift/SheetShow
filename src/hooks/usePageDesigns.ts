import { useEffect, useState } from "react";
import type { RecordRow, Sheet } from "../types";
import type { Doc } from "../lib/document";
import { newPageId, nextPageName, withBackSide, withoutPage, withPage, withPageName, withPaperSize } from "../lib/pages";
import type { CardSelection } from "./useCards";

type Options = {
  doc: { set: (update: (d: Doc) => Doc, options?: { coalesce?: string }) => void };
  D: Doc;
  sheet: Sheet;
  seq: { pageId: string; base?: number }[];
  activeRecordCount: number;
  setSheetIndex: (index: number) => void;
  setRecordIndex: (index: number) => void;
  setCardSel: (sel: CardSelection) => void;
};

/** Page designs and the print plan: going to a page, adding, renaming and deleting pages, adding a back side, and paper size. */
export function usePageDesigns({ doc, D, sheet, seq, activeRecordCount, setSheetIndex, setRecordIndex, setCardSel }: Options) {
  const goToPage = (pageId: string) => {
    const K = Math.max(0, seq.findIndex((r) => r.pageId === pageId));
    setSheetIndex(K); setRecordIndex(Math.min(seq[K]?.base ?? 0, Math.max(0, activeRecordCount - 1))); setCardSel(null);
  };
  /** After adding a page, show it as soon as the print run includes it. */
  const [wantPage, setWantPage] = useState<string | null>(null);
  useEffect(() => { if (wantPage && seq.some((r) => r.pageId === wantPage)) { goToPage(wantPage); setWantPage(null); } });
  const setPaperSize = (pageWidth: number, pageHeight: number) => doc.set((d) => withPaperSize(d, pageWidth, pageHeight), { coalesce: "paper-size" });
  /** Adds a page design (a copy of this one's settings, with an empty grid when `blank`) and makes it print after the others. */
  const addPage = (options: { name?: string; from?: Sheet; step?: boolean } = {}) => {
    const id = newPageId();
    doc.set((d) => withPage(d, { id, name: options.name ?? nextPageName(d.pages.map((p) => p.name), "Page"), from: options.from ?? { ...sheet, placements: undefined }, step: options.step }));
    setWantPage(id);
    return id;
  };
  const renamePage = (id: string, name: string) => doc.set((d) => withPageName(d, id, name), { coalesce: `page-name:${id}` });
  const deletePage = (id: string) => {
    if (D.pages.length < 2 || D.pages[0].id === id) return;
    doc.set((d) => withoutPage(d, id));
    setCardSel(null); setRecordIndex(0); setSheetIndex(0);
  };
  const addBackSide = (id: string) => doc.set((d) => withBackSide(d, id, newPageId()));
  return { goToPage, setPaperSize, addPage, renamePage, deletePage, addBackSide };
}
