import { useEffect, useState } from "react";
import type { CharStyle, DesignItem, TextRun } from "../types";
import type { TextSel } from "../components/inspector/types";
import { changeChars, draftOf, patchFromDraft } from "../lib/textEdit";

type Options = {
  /** The objects as they show now (per-record edits applied). */
  items: DesignItem[];
  selectedIds: string[];
  /** Field names a typed {{token}} can link to. */
  knownFields: string[];
  /** Editing happens on the template canvas; leaving it saves. */
  onTemplate: boolean;
  updateItem: (id: string, patch: Partial<DesignItem>, coalesce?: string) => void;
};

/**
 * Editing the words of a text object: the on-canvas editor's draft, the highlighted stretch, and character styling that applies to
 * that stretch (or the whole text). Interface state only; the document changes through `updateItem`.
 */
export function useTextEditing({ items, selectedIds, knownFields, onTemplate, updateItem }: Options) {
  const [inlineEdit, setInlineEdit] = useState<{ id: string; draft: string; runs?: TextRun[] } | null>(null);
  const [textSel, setTextSel] = useState<TextSel | null>(null);
  useEffect(() => { if (textSel && !(selectedIds.length === 1 && selectedIds[0] === textSel.id)) setTextSel(null); }, [selectedIds, textSel]);

  const styleChars = (id: string, change: CharStyle) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const editing = inlineEdit?.id === id ? inlineEdit : null;
    const text = editing ? editing.draft : item.text ?? "";
    const sel = textSel?.id === id && textSel.to > textSel.from && !item.field ? textSel : null;
    const { runs, boxPatch } = changeChars(text, editing ? editing.runs : item.runs, sel, change);
    if (editing) { setInlineEdit({ ...editing, runs }); if (Object.keys(boxPatch).length) updateItem(id, boxPatch, `chars:${id}`); }
    else updateItem(id, { ...boxPatch, runs }, `chars:${id}:${Object.keys(change).join()}`);
  };
  const setTextAndRuns = (id: string, text: string, runs?: TextRun[]) => {
    if (inlineEdit?.id === id) setInlineEdit({ ...inlineEdit, draft: text, runs });
    else updateItem(id, { text, runs }, `text:${id}`);
  };
  const startInlineEdit = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (item?.type === "text") setInlineEdit({ id, ...draftOf(item) });
  };
  const finishInlineEdit = (save: boolean) => {
    const edit = inlineEdit;
    setInlineEdit(null);
    const item = edit && items.find((i) => i.id === edit.id);
    if (!edit || !item || !save) return;
    const patch = patchFromDraft(item, edit.draft, edit.runs, knownFields);
    if (patch) updateItem(item.id, patch);
  };
  useEffect(() => { if (inlineEdit && !onTemplate) finishInlineEdit(true); }); // leaving the template saves the edit

  return { inlineEdit, setInlineEdit, textSel, setTextSel, styleChars, setTextAndRuns, startInlineEdit, finishInlineEdit };
}
