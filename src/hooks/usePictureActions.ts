import type { Asset, DesignItem, RecordRow } from "../types";
import type { ItemPatch } from "../types";
import type { useImageLibrary } from "./useImageLibrary";
import { checkImageUrls } from "../lib/webImages";
import { chosenPicturePatch, checkedMessage, dataDrivenPictureItem, pictureItem, referenceItem, savedMessage, savingMessage, webUrlsFor, withPictureOverrides } from "../lib/pictures";
import { ID } from "../lib/records";

export type LibraryDialog = null | { kind: "insert"; reference?: boolean } | { kind: "pick"; itemId: string; target: "asset" | "fallback" };
type Status = null | { text: string; kind: "info" | "ok" | "warn"; busy?: boolean; detail?: string[] };

type Options = {
  library: ReturnType<typeof useImageLibrary>;
  libraryDialog: LibraryDialog;
  setLibraryDialog: (dialog: LibraryDialog) => void;
  setReviewItemId: (id: string | null) => void;
  setStatus: (status: Status) => void;
  template: { width: number; height: number };
  items: DesignItem[];
  fields: string[];
  currentRecord: RecordRow;
  activeRecords: RecordRow[];
  history: { set: (update: (list: DesignItem[]) => DesignItem[]) => void };
  addItem: (item: DesignItem) => void;
  updateItem: (id: string, patch: Partial<DesignItem>) => void;
  setSelectedIds: (ids: string[]) => void;
  setWorkspace: (w: "template" | "layout") => void;
  setPreview: (on: boolean) => void;
  /** Editing one record's copy on the page layout: the picture applies to that record only. */
  instanceEdit: { recordId: string } | null;
  setInstanceItem: (recordId: string, itemId: string, patch: ItemPatch) => void;
};

/** Putting pictures on objects: insert, choose or replace, per-record overrides, and saving web pictures into the library. */
export function usePictureActions({ library, libraryDialog, setLibraryDialog, setReviewItemId, setStatus, template, items, fields, currentRecord, activeRecords, history, addItem, updateItem, setSelectedIds, setWorkspace, setPreview, instanceEdit, setInstanceItem }: Options) {
  const insertPicture = (asset: Asset) => {
    if (libraryDialog?.kind === "insert" && libraryDialog.reference) {
      const item = referenceItem(asset, template);
      history.set((list) => [item, ...list]);
      setSelectedIds([item.id]); setWorkspace("template"); setPreview(false); setLibraryDialog(null);
      return;
    }
    addItem(pictureItem(asset));
    setLibraryDialog(null);
  };
  const insertDataDriven = () => { addItem(dataDrivenPictureItem(fields)); setLibraryDialog(null); };
  const choosePicture = (itemId: string, target: "asset" | "fallback", asset: Asset) => {
    if (instanceEdit) {
      setInstanceItem(instanceEdit.recordId, itemId, target === "fallback" ? { fallbackAssetId: asset.id } : { assetId: asset.id, assetName: asset.name, imageSource: null, src: null });
      setLibraryDialog(null);
      return;
    }
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    updateItem(itemId, chosenPicturePatch(item, target, asset));
    setLibraryDialog(null);
  };
  const setOverrides = (itemId: string, changes: Record<string, string | null>) =>
    history.set((list) => list.map((item) => (item.id === itemId ? withPictureOverrides(item, changes) : item)));
  const webUrls = (item: DesignItem) => webUrlsFor(item, activeRecords, library.resolver);
  const cacheWebPictures = async (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    const urls = webUrls(item);
    if (!urls.length) { setStatus({ text: "Everything from the web is already saved in the library.", kind: "ok" }); return; }
    setStatus(savingMessage(urls.length));
    const result = await library.addRemote(urls, (done, total) => setStatus({ text: `Saving web pictures… ${done} of ${total}`, kind: "info", busy: true }));
    setStatus(savedMessage(result.added, urls.length, result.failed));
  };
  const checkWebPictures = async (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    const urls = webUrls(item);
    if (!urls.length) { setStatus({ text: "No web pictures to check (they’re all saved in the library or the rule has none).", kind: "ok" }); return; }
    setStatus({ text: `Checking ${urls.length} web address${urls.length === 1 ? "" : "es"}…`, kind: "info", busy: true });
    const result = await checkImageUrls(urls, (done, total) => setStatus({ text: `Checking web pictures… ${done} of ${total}`, kind: "info", busy: true }));
    setStatus(checkedMessage(result.loaded.size, [...result.failed]));
  };
  const imageTools = { webCount: (item: DesignItem) => webUrls(item).length, onCacheWeb: cacheWebPictures, onCheckWeb: checkWebPictures, library, columns: fields, record: currentRecord, records: activeRecords, onChoose: (itemId: string, target: "asset" | "fallback") => setLibraryDialog({ kind: "pick", itemId, target }), onReview: (itemId: string) => setReviewItemId(itemId) };
  return { insertPicture, insertDataDriven, choosePicture, setOverrides, imageTools };
}
