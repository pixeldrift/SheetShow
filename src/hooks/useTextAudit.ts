import { useMemo, useState } from "react";
import type { DesignItem, InstanceOverride, RecordRow, Sheet, Variant, VariantRule } from "../types";
import type { RecordMeta } from "../types";
import { instanceIssues, itemLabel, recordLabel, textProblem, type Issue, type TextProblemKind } from "../lib/audit";
import { pickVariant } from "../lib/instances";
import { ID } from "../lib/records";
import { useSettled } from "./useSettled";
import type { InstanceInfo } from "../components/LayoutStage";

type Options = {
  activeRecords: RecordRow[];
  instanceFor: (record: RecordRow, index: number, slot: number) => InstanceInfo;
  metaFor: (index: number) => RecordMeta;
  slots: number;
  perSheet: number;
  template: { width: number; height: number };
  auditDialog: unknown;
  items: DesignItem[];
  allItems: unknown;
  instanceOverrides: Record<string, InstanceOverride>;
  rules: VariantRule[];
  variants: Variant[];
  variantId: string;
  sheet: Sheet;
  workspace: string;
  preview: boolean;
  seq: { base?: number; limit?: number }[];
  currentPage: number;
  selected: DesignItem | null;
};

/** The text-fit check: which texts get cut off or run off the card, for which records. Feeds the audit dialog, canvas warnings and Properties. */
export function useTextAudit({ activeRecords, instanceFor, metaFor, slots, perSheet, template, auditDialog, items, allItems, instanceOverrides, rules, variants, variantId, sheet, workspace, preview, seq, currentPage, selected }: Options) {
  const [warnPopup, setWarnPopup] = useState<{ itemId: string; x: number; y: number } | null>(null);
  const computeIssues = (indices: number[]): Issue[] => {
    const out: Issue[] = [];
    for (const index of indices) {
      const record = activeRecords[index];
      if (!record) continue;
      for (const { item, kind, atMin } of instanceIssues(instanceFor(record, index, index % slots).items, record, metaFor(index), { w: template.width, h: template.height }))
        out.push({ recordId: record[ID], recordIndex: index, recordLabel: recordLabel(record), itemId: item.id, itemLabel: itemLabel(item), kind, atMin });
    }
    return out;
  };
  const allIndices = () => activeRecords.map((_, i) => i);
  const issues = useMemo(() => (auditDialog ? computeIssues(allIndices()) : []), [auditDialog, items, allItems, instanceOverrides, activeRecords, rules, variants, sheet]); // eslint-disable-line react-hooks/exhaustive-deps
  const sheetIssueCount = workspace === "layout" && !preview
    ? computeIssues(Array.from({ length: perSheet }, (_, k) => (seq[currentPage]?.base ?? 0) + k).filter((i) => i < Math.min(activeRecords.length, seq[currentPage]?.limit ?? 0))).length : 0;
  /**
   * For every text in the template being edited: the records (of those that use this template) where it will cause trouble, meaning
   * it is cut off, runs off the card, or spills out of a visible box. Drives the warning icons on the canvas and the note in Properties.
   */
  const cardSize = { w: template.width, h: template.height };
  // The text-fit check lays out every record, so it waits until you pause rather than running on every keystroke.
  const settledItems = useSettled(items, 450);
  const textTrouble = useMemo(() => {
    const byItem = new Map<string, { index: number; kind: TextProblemKind }[]>();
    let total = 0;
    if (workspace !== "template" || preview) return { byItem, total };
    const texts = settledItems.filter((i) => i.type === "text" && i.visible !== false && !i.reference);
    for (let i = 0; i < Math.min(activeRecords.length, 600); i++) {
      if (pickVariant(rules, variants, activeRecords[i], i, i % slots, sheet.variantBasis ?? "record") !== variantId) continue;
      total++;
      const meta = metaFor(i);
      for (const item of texts) {
        const problem = textProblem(item, activeRecords[i], meta, cardSize);
        if (problem) { const list = byItem.get(item.id) ?? []; list.push({ index: i, kind: problem.kind }); byItem.set(item.id, list); }
      }
    }
    return { byItem, total };
  }, [settledItems, activeRecords, rules, variants, variantId, sheet, template, workspace, preview]); // eslint-disable-line react-hooks/exhaustive-deps
  const fitNote = (() => {
    if (!selected || selected.type !== "text" || workspace !== "template" || !textTrouble.total) return null;
    const bad = textTrouble.byItem.get(selected.id)?.length ?? 0;
    return { bad: bad > 0, text: bad ? `${bad} of ${textTrouble.total} record${textTrouble.total === 1 ? "" : "s"} ${bad === 1 ? "has" : "have"} text that is cut off or runs off the card.` : `All ${textTrouble.total} record${textTrouble.total === 1 ? "" : "s"} fit.` };
  })();
  /** The warning icon's popup: which records have trouble in this text. */

  return { computeIssues, allIndices, issues, sheetIssueCount, cardSize, textTrouble, fitNote, warnPopup, setWarnPopup };
}
