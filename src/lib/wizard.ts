import type { DesignItem } from "../types";
import { prettyField, uid } from "./data";

export type WizardOptions = {
  /** The fields to lay out, in order. */
  fields: string[];
  /** The first field is a larger heading (a name, a title). */
  heading: boolean;
  /** Where each field's name goes: beside its value, above it, or not shown. */
  labels: "beside" | "above" | "none";
  /** Rows close up when their field is blank, and the card grows and shrinks with its content. */
  stack: boolean;
  /** A thin line after the last row. */
  divider: boolean;
  /** No line after the last record. */
  dividerSkipsLast: boolean;
  /** The template's width (inches). */
  width: number;
};

const MARGIN = 0.15, ROW_GAP = 0.07;
const INK = "#26352f", MUTED = "#8a9288", LINE = "#d6dad4";

/**
 * Lays chosen fields out as rows, ready to use: linked text objects in one stacking group, so a field with nothing in it takes no room.
 * A field's name and value overlap by a hair so they count as one row and go together.
 */
export function buildFlowLayout(o: WizardOptions): { items: DesignItem[]; height: number } {
  const groupId = uid();
  const inner = Math.max(0.5, o.width - MARGIN * 2);
  const out: DesignItem[] = [];
  let y = MARGIN;
  const base = (): Pick<DesignItem, "groupId" | "groupName" | "stack" | "visible"> => ({ groupId, groupName: "Fields", visible: true, ...(o.stack ? { stack: { dir: "down" as const } } : {}) });
  o.fields.forEach((field, k) => {
    const heading = o.heading && k === 0;
    const size = heading ? 16 : 10.5;
    const rowH = Math.round(((size * 1.25) / 72) * 100) / 100;
    const labelOn = o.labels !== "none" && !heading;
    const labelText = prettyField(field);
    if (labelOn && o.labels === "above") {
      const labelH = 0.14;
      out.push({ id: uid(), type: "text", x: MARGIN, y, w: inner, h: labelH + 0.03, text: labelText, fontSize: 7, weight: 700, caps: true, letterSpacing: 40, color: MUTED, ...base() });
      y += labelH;
      out.push({ id: uid(), type: "text", x: MARGIN, y, w: inner, h: rowH, field, text: prettyField(field), fontSize: size, color: INK, weight: 500, ...base() });
      y += rowH;
    } else if (labelOn) {
      const labelW = Math.min(1.1, inner * 0.38);
      out.push({ id: uid(), type: "text", x: MARGIN, y: y + 0.02, w: labelW, h: rowH, text: labelText, fontSize: 7.5, weight: 700, caps: true, letterSpacing: 40, color: MUTED, ...base() });
      out.push({ id: uid(), type: "text", x: MARGIN + labelW + 0.05, y, w: inner - labelW - 0.05, h: rowH, field, text: prettyField(field), fontSize: size, color: INK, weight: 500, ...base() });
      y += rowH;
    } else {
      out.push({ id: uid(), type: "text", x: MARGIN, y, w: inner, h: rowH, field, text: prettyField(field), fontSize: size, color: INK, weight: heading ? 700 : 500, ...base() });
      y += rowH;
    }
    y += ROW_GAP;
  });
  if (o.divider) {
    y += 0.03;
    out.push({
      id: uid(), type: "rect", x: MARGIN, y, w: inner, h: 0.012, fill: LINE, stroke: "none", name: "Divider", ...base(),
      ...(o.dividerSkipsLast ? { rules: [{ id: uid(), when: { match: "all" as const, conditions: [{ id: uid(), field: "__last_record", op: "equals" as const, value: "yes" }] }, effects: { visible: false } }] } : {}),
    });
    y += 0.012;
  }
  return { items: out, height: Math.round((y + MARGIN) * 100) / 100 };
}
