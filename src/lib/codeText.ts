import type { CodeSpec, RecordMeta, RecordRow } from "../types";
import { mergeText, specialValues } from "./merge";
import { codeString, type CodeContent } from "./codeContent";

/** The text a code says for one record: every entry has its {{field}} tags filled in, then the content builder makes the string. */
export function codeText(spec: CodeSpec, record: RecordRow, meta: RecordMeta): string {
  const specials = specialValues(meta);
  const merged = Object.fromEntries(Object.entries(spec.content).map(([k, v]) => [k, typeof v === "string" && k !== "kind" ? mergeText(v, record, specials) : v])) as CodeContent;
  return codeString(merged);
}

import { qrProblem } from "./qr";
import { code128Problem } from "./code128";

/** Why this code cannot be made for this record's text (plain words), or null when it is fine. */
export function codeProblem(spec: CodeSpec, text: string, hasLogo: boolean): string | null {
  if (spec.symbology === "code128") return code128Problem(text);
  return qrProblem(text, spec.ecc ?? (hasLogo ? "H" : "M"));
}

export type CodeAudit = { total: number; blank: number; duplicate: number; unscannable: number; samples: string[] };

/** What a code says across all records: how many are blank, repeated or can't be made, plus the first few strings. */
export function codeAudit(spec: CodeSpec, records: RecordRow[], hasLogo = false, sampleCount = 3): CodeAudit {
  const seen = new Map<string, number>();
  let blank = 0, unscannable = 0;
  const samples: string[] = [];
  records.forEach((record, i) => {
    const text = codeText(spec, record, { recordNumber: i + 1, pageNumber: 1, recordCount: records.length, pageCount: 1 });
    if (samples.length < sampleCount) samples.push(text);
    if (!text) { blank++; return; }
    seen.set(text, (seen.get(text) ?? 0) + 1);
    if (codeProblem(spec, text, hasLogo)) unscannable++;
  });
  let duplicate = 0;
  seen.forEach((n) => { if (n > 1) duplicate += n; });
  return { total: records.length, blank, duplicate, unscannable, samples };
}
