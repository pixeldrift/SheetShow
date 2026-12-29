import type { DesignItem, InstanceOverride, RecordMeta, Placement, RecordRow, Sheet } from "../types";
import { PX_PER_IN } from "../lib/data";
import { TemplateThumbnail } from "./ItemShape";
import { useCardShape } from "./CardShape";
import type { Finish } from "../lib/finish";
import { tileWindow } from "../lib/tiles";
import { cardTransform, cropMarkLines, footprint, placementsOf, recordAt } from "../lib/placements";
import { DESIGN } from "../lib/designColors";

/** What one record renders: the objects after its template, rules and override are applied. */
export type InstanceInfo = { variantId: string; items: DesignItem[]; override?: InstanceOverride; /** This record's card size when the template grows with its content. */ size?: { w: number; h: number } };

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
  /** For a tiled page design: which tile of the design this sheet shows. */
  tile?: number;
  /** For a page design that flows by content: where each card sits (each with its own height). */
  flow?: Placement[];
};

/**
 * One printed sheet with no editor around it: every card at its true physical position, artwork clipped to the card (or running out
 * into the bleed), and crop marks when the page design asks for them. The editor's preview, the Output tab and the print run all use it.
 */
export function SheetView({ sheet, templateWidth, templateHeight, records, instanceFor, pageId, base, limit, pageNumber, pageCount, bleed, finish, radius, offset, zoom, tile, flow }: SheetViewProps) {
  if (sheet.tile) return <TiledSheet {...{ sheet, templateWidth, templateHeight, records, instanceFor, pageId, base, limit, pageNumber, pageCount, bleed, finish, radius, offset, zoom }} tile={tile ?? 0} />;
  const round = useCardShape() === "round";
  const ox = offset?.x ?? 0, oy = offset?.y ?? 0;
  const list = flow ?? placementsOf(sheet, templateWidth, templateHeight);
  const marks = sheet.cropMarks && !flow ? cropMarkLines(list, templateWidth, templateHeight, sheet.pageWidth, sheet.pageHeight) : [];
  return (
    <div className="layout-page" data-page-id={pageId} style={{ width: sheet.pageWidth * PX_PER_IN, height: sheet.pageHeight * PX_PER_IN }}>
      {list.map((card, slot) => {
        const index = recordAt(list, card, base);
        const fp = flow ? { w: card.w ?? templateWidth, h: card.h ?? templateHeight } : footprint(card, templateWidth, templateHeight);
        const record = index < limit ? records[index] : undefined;
        const meta: RecordMeta | null = record ? { recordNumber: index + 1, pageNumber, recordCount: records.length, pageCount } : null;
        const info = record ? instanceFor(record, index, slot, card.variantId) : null;
        const art = record && meta && info
          ? <TemplateThumbnail items={info.items} record={record} width={flow ? fp.w : info.size?.w ?? templateWidth} height={flow ? fp.h : info.size?.h ?? templateHeight} bleed={bleed} finish={finish} radius={radius} meta={meta} quiet zoom={zoom} />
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

/** One page of a tiled design: a window onto the big design, kept inside the page margins, with corner ticks and overlap guides. */
function TiledSheet({ sheet, templateWidth, templateHeight, records, instanceFor, pageId, base, limit, pageNumber, pageCount, bleed, finish, radius, offset, zoom, tile }: SheetViewProps & { tile: number }) {
  const ox = offset?.x ?? 0, oy = offset?.y ?? 0;
  const win = tileWindow(sheet, templateWidth, templateHeight, tile);
  const mx = sheet.marginX + ox, my = sheet.marginY + oy;
  const record = base < limit ? records[base] : undefined;
  const meta: RecordMeta | null = record ? { recordNumber: base + 1, pageNumber, recordCount: records.length, pageCount } : null;
  const info = record ? instanceFor(record, base, 0) : null;
  const marks = sheet.tile?.marks !== false;
  const tick = Math.min(0.2, Math.max(sheet.marginX, sheet.marginY) * 0.8);
  const L = mx, T = my, R = mx + win.w, B = my + win.h;
  const lines: [number, number, number, number][] = [];
  if (marks && tick > 0.04) {
    for (const [x, sx] of [[L, -1], [R, 1]] as const) for (const [y, sy] of [[T, -1], [B, 1]] as const) {
      lines.push([x, y + sy * 0.02, x, y + sy * tick], [x + sx * 0.02, y, x + sx * tick, y]);
    }
  }
  // Where the neighboring page's edge lies on this page: line the pages up on these.
  const guides: [number, number, number, number][] = [];
  if (marks && win.overlap > 0) {
    if (win.col > 0) guides.push([L + win.overlap, T, L + win.overlap, B]);
    if (win.col < win.cols - 1) guides.push([R - win.overlap, T, R - win.overlap, B]);
    if (win.row > 0) guides.push([L, T + win.overlap, R, T + win.overlap]);
    if (win.row < win.rows - 1) guides.push([L, B - win.overlap, R, B - win.overlap]);
  }
  return (
    <div className="layout-page" data-page-id={pageId} style={{ width: sheet.pageWidth * PX_PER_IN, height: sheet.pageHeight * PX_PER_IN }}>
      <div style={{ position: "absolute", left: mx * PX_PER_IN, top: my * PX_PER_IN, width: win.w * PX_PER_IN, height: win.h * PX_PER_IN, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: -win.x * PX_PER_IN, top: -win.y * PX_PER_IN, width: templateWidth * PX_PER_IN, height: templateHeight * PX_PER_IN }}>
          {record && meta && info
            ? <TemplateThumbnail items={info.items} record={record} width={templateWidth} height={templateHeight} bleed={bleed} finish={finish} radius={radius} meta={meta} quiet zoom={zoom} />
            : <span className="empty-slot">Empty</span>}
        </div>
      </div>
      {marks && (
        <svg className="crop-marks" width={sheet.pageWidth * PX_PER_IN} height={sheet.pageHeight * PX_PER_IN} viewBox={`0 0 ${sheet.pageWidth} ${sheet.pageHeight}`}>
          {lines.map((m, i) => <line key={i} x1={m[0]} y1={m[1]} x2={m[2]} y2={m[3]} />)}
          {guides.map((m, i) => <line key={`g${i}`} x1={m[0]} y1={m[1]} x2={m[2]} y2={m[3]} strokeDasharray="0.06 0.06" strokeWidth={0.008} opacity={0.55} />)}
          {sheet.marginY >= 0.2 && <text x={sheet.pageWidth / 2} y={Math.max(0.12, sheet.marginY * 0.62)} textAnchor="middle" fontSize={0.1} fontFamily="DM Sans, sans-serif" fill={DESIGN.black} stroke="none">{`Tile ${win.index + 1} of ${win.count} · row ${win.row + 1}, column ${win.col + 1}`}</text>}
        </svg>
      )}
    </div>
  );
}
