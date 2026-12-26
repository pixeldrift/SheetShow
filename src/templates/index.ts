import type { Project } from "../types";
import { BUILT_IN_PRESETS, type TemplatePreset } from "./presets";
import { PIN_PRESETS } from "./pins";
import { PAPER_PRESETS } from "./paper";

/**
 * Presets you add yourself: save a project with “Save to file” (a .json with no pictures) and drop it into
 * src/templates/. An optional "description" and "stock" in the file are shown on its card.
 */
const files = import.meta.glob("./*.json", { eager: true, import: "default" }) as Record<string, Project & { description?: string; stock?: string }>;

const fromFiles: TemplatePreset[] = Object.entries(files)
  .filter(([, p]) => p && p.version === 1 && Array.isArray(p.items) && p.template && p.sheet)
  .map(([path, p]) => {
    const id = path.replace(/^\.\//, "").replace(/\.json$/, "");
    const slots = p.sheet.columns * p.sheet.rows;
    return {
      id, name: p.name || id,
      description: p.description ?? "",
      stock: p.stock ?? `${p.template.width} × ${p.template.height} in · ${slots} per sheet`,
      project: p,
    };
  });

/** A plain letter-size page to design on, with nothing to fill in. The first choice in the gallery. */
const BLANK_LETTER: TemplatePreset = {
  id: "blank-letter", name: "Blank letter page", description: "A clean 8.5 × 11 in page to design anything on. No data needed.", stock: "US Letter · 1 per sheet",
  project: { version: 1, name: "Untitled design", fileName: "data.csv", records: [{ Name: "" }], items: [], template: { width: 8.5, height: 11 }, sheet: { pageWidth: 8.5, pageHeight: 11, columns: 1, rows: 1, gapX: 0, gapY: 0, marginX: 0, marginY: 0, repeatMode: "next", cropMarks: false }, fonts: [] },
};

export const TEMPLATE_PRESETS: TemplatePreset[] = [BLANK_LETTER, ...BUILT_IN_PRESETS, ...PAPER_PRESETS, ...PIN_PRESETS, ...fromFiles];
