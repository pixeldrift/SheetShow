import type { CodeSpec, RecordMeta, RecordRow } from "../types";
import { mergeText, specialValues } from "./merge";
import { codeString, type CodeContent } from "./codeContent";

/** The text a code says for one record: every entry has its {{field}} tags filled in, then the content builder makes the string. */
export function codeText(spec: CodeSpec, record: RecordRow, meta: RecordMeta): string {
  const specials = specialValues(meta);
  const merged = Object.fromEntries(Object.entries(spec.content).map(([k, v]) => [k, typeof v === "string" && k !== "kind" ? mergeText(v, record, specials) : v])) as CodeContent;
  return codeString(merged);
}
