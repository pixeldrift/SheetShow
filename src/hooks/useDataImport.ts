import { useState } from "react";
import Papa from "papaparse";
import type { DesignItem, RecordRow } from "../types";
import type { Doc } from "../lib/document";
import { mapAllTemplates } from "../lib/document";
import { withIds } from "../lib/records";
import { adaptSampleDesign, decideIncoming, needsFieldMatching } from "../lib/importFlow";

export type PendingImport = { records: RecordRow[]; fileName: string; stage: "choose" | "map" };

type Options = {
  doc: { set: (update: (d: Doc) => Doc) => void };
  recordHistory: { set: (update: () => RecordRow[]) => void };
  records: RecordRow[];
  items: DesignItem[];
  setRecordIndex: (index: number) => void;
  /** Closes the paste and Google Sheets dialogs once their records arrive. */
  closeSourceDialogs: () => void;
};

/** Bringing records in: from a file, pasted cells or a Google Sheet, then replace, add or merge, and matching the template's links. */
export function useDataImport({ doc, recordHistory, records, items, setRecordIndex, closeSourceDialogs }: Options) {
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
  const adoptData = (next: RecordRow[], name: string, mapping?: Record<string, string | null>) => {
    doc.set((d) => ({ ...d, records: withIds(next), fileName: name, items: mapping ? mapAllTemplates(d.items, mapping) : d.items }));
    setRecordIndex(0);
    setPendingImport(null);
  };

  /** Use the new records in place of the current ones, matching the template's links first if it needs columns they lack. */
  const replaceWith = (incoming: { records: RecordRow[]; fileName: string }) => {
    if (needsFieldMatching(items, incoming.records)) setPendingImport({ ...incoming, stage: "map" });
    else adoptData(incoming.records, incoming.fileName);
  };
  const replaceWithImport = () => { if (pendingImport) replaceWith(pendingImport); };
  /**
   * New records are coming in. If the current ones are only the built-in sample (or nothing has been typed), there is nothing to
   * replace or merge with, so they simply arrive; the untouched sample card adapts to the new columns, or gives way to a blank design.
   */
  const beginImport = (incoming: RecordRow[], name: string) => {
    const decision = decideIncoming({ records, items });
    if (decision === "choose") { setPendingImport({ records: incoming, fileName: name, stage: "choose" }); return; }
    if (decision === "replace") { replaceWith({ records: incoming, fileName: name }); return; }
    doc.set((d) => ({ ...d, records: withIds(incoming), fileName: name, items: adaptSampleDesign(d.items, incoming) }));
    setRecordIndex(0);
  };
  /** "Add" or "Merge": the finished list, as one undo step. */
  const combineImport = (rows: RecordRow[]) => { recordHistory.set(() => rows); setPendingImport(null); };
  /** Records that came from somewhere other than a file (pasted cells, a Google Sheet): ask replace, add or merge. */
  const importRecords = (records: RecordRow[], name: string) => {
    closeSourceDialogs();
    if (!records.length) { window.alert("No records were found."); return; }
    beginImport(records, name);
  };
  const importData = (file: File) => {
    Papa.parse<RecordRow>(file, {
      header: true, skipEmptyLines: true,
      complete: (result) => {
        const cleaned = result.data.filter((row) => Object.values(row).some((v) => String(v ?? "").trim()));
        if (!cleaned.length) { window.alert("No records were found in that file."); return; }
        beginImport(cleaned, file.name); // ask replace, add or merge, unless there is only sample data to replace
      },
      error: () => window.alert("That file could not be read."),
    });
  };


  return { pendingImport, setPendingImport, adoptData, replaceWithImport, combineImport, importRecords, importData };
}
