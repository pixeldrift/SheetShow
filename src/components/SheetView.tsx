import type { DesignItem, InstanceOverride, RecordMeta, RecordRow, Sheet } from "../types";
import { PX_PER_IN } from "../lib/data";
import { TemplateThumbnail } from "./ItemShape";
import { useCardShape } from "./CardShape";
import type { Finish } from "../lib/finish";
import { cardTransform, cropMarkLines, footprint, placementsOf, recordAt } from "../lib/placements";

/** What one record renders: the objects after its template, rules and override are applied. */
export type InstanceInfo = { variantId: string; items: DesignItem[]; override?: InstanceOverride };

export type SheetViewProps = {
  sheet: Sheet;
  /** Card size in inches. */
  templateWidth: number;
  templateHeight: number;
  records: RecordRow[];
  /** The objects one record renders on this card (see `resolveRecord`). */
  instanceFor: (record: RecordRow, index: number, slot: number, variantId?: string) => InstanceInfo;
  /** Which page design this is (a hook for the host, put on the page as `data-page-id`). */
  pageId?: string;
  /** The record the first card shows, and the record this sheet stops before (the last sheet of a set may end early). */
  base: number;
  limit: number;
  pageNumber: number;
  pageCount: number;
  /** Bleed in inches: each card's artwork runs this far past its trim edge, into the gaps. */
  bleed?: number;
  /** The physical look over each card (preview only; never printed). */
  finish?: Finish;
  /** Corner radius of each card in inches (preview only). */
  radius?: number;
  /** Printer calibration: shifts every card, and the crop marks, by this many inches. */
  offset?: { x: number; y: number };
  zoom?: number;
};

/**
 * One printed sheet with no editor around it: every card at its true physical position, artwork clipped to the card (or running out
 * into the bleed), and crop marks when the page design asks for them. The editor's preview, the Output tab and the print run all use it.
 */
export function SheetView({ sheet, templateWidth, templateHeight, records, instanceFor, pageId, base, limit, pageNumber, pageCount, bleed, finish, radius, offset, zoom }: SheetViewProps) {
  const round = useCardShape() === "round";
  const ox = offset?.x ?? 0, oy = offset?.y ?? 0;
  const list = placementsOf(sheet, templateWidth, templateHeight);
  const marks = sheet.cropMarks ? cropMarkLines(list, templateWidth, templateHeight, sheet.pageWidth, sheet.pageHeight) : [];
  return (
    <div className="layout-page" data-page-id={pageId} style={{ width: sheet.pageWidth * PX_PER_IN, height: sheet.pageHeight * PX_PER_IN }}>
      {list.map((card, slot) => {
        const index = recordAt(list, card, base);
        const fp = footprint(card, templateWidth, templateHeight);
        const record = index < limit ? records[index] : undefined;
        const meta: RecordMeta | null = record ? { recordNumber: index + 1, pageNumber, recordCount: records.length, pageCount } : null;
        const info = record ? instanceFor(record, index, slot, card.variantId) : null;
        const art = record && meta && info
          ? <TemplateThumbnail items={info.items} record={record} width={templateWidth} height={templateHeight} bleed={bleed} finish={finish} radius={radius} meta={meta} quiet zoom={zoom} />
          : <span className="empty-slot">Empty</span>;
        return (
          <div key={card.id} className={round ? "layout-slot round" : "layout-slot"} style={{ left: (card.x + ox) * PX_PER_IN, top: (card.y + oy) * PX_PER_IN, width: fp.w * PX_PER_IN, height: fp.h * PX_PER_IN }}>
            {card.rotation || card.mirror
              ? <div className="card-rotor" style={{ left: ((fp.w - templateWidth) / 2) * PX_PER_IN, top: ((fp.h - templateHeight) / 2) * PX_PER_IN, width: templateWidth * PX_PER_IN, height: templateHeight * PX_PER_IN, transform: cardTransform(card) }}>{art}</div>
              : art}
          </div>
        );
      })}
      {marks.length > 0 && (
        <svg className="crop-marks" width={sheet.pageWidth * PX_PER_IN} height={sheet.pageHeight * PX_PER_IN} viewBox={`0 0 ${sheet.pageWidth} ${sheet.pageHeight}`}>
          {marks.map((m, i) => <line key={i} x1={m[0] + ox} y1={m[1] + oy} x2={m[2] + ox} y2={m[3] + oy} />)}
        </svg>
      )}
    </div>
  );
}
