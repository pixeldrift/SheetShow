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
