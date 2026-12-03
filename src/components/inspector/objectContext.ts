import type { CharStyle, DesignItem } from "../../types";
import type { FontLibrary } from "../../hooks/useFontLibrary";
import type { ImageTools } from "../ItemStyleSections";
import type { MultiInfo, Props, TextSel } from "./types";

/** What the sections of an object's properties share: the object (or the merge of several), how to change it, and the character-style range. */
export type ObjectCtx = {
  /** With several objects selected, a merge of them: differing values are blank and listed in `multi.mixed`. */
  item: DesignItem;
  /** The values shown for character-style settings: the highlighted range's, or the whole text's. */
  view: DesignItem;
  multi?: MultiInfo;
  tx?: Props["text"];
  ranged: TextSel | null;
  styled: { style: CharStyle; mixed: Set<string> } | null;
  patch: (p: Partial<DesignItem>, key?: string) => void;
  /** Changes a character-style setting on the highlighted range, or on the whole text when nothing is highlighted. */
  setChar: (change: CharStyle) => void;
  mixed: (key: string) => boolean;
  imageTools: ImageTools;
  fontLibrary: FontLibrary;
  fitNote?: { text: string; bad: boolean } | null;
  instanceMode?: boolean;
  onFitReview?: () => void;
  onUpdate: Props["onUpdate"];
  onDuplicate: () => void;
  onDelete: () => void;
  isText: boolean;
  isImage: boolean;
};
