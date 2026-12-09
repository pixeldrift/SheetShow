import type { DesignItem, RecordMeta, RecordRow } from "../types";
import { isWebUrl, type Resolver } from "./images";
import { instanceIssues } from "./audit";
import { codeText } from "./codeText";
import { qrProblem } from "./qr";
import { checkImageUrls } from "./webImages";

export type PreflightInput = {
  indices: number[];
  records: RecordRow[];
  /** The objects that print for a record (conditions and per-record edits applied). */
  itemsFor: (record: RecordRow, index: number) => DesignItem[];
  metaFor: (index: number) => RecordMeta;
  card: { w: number; h: number };
  resolver: Pick<Resolver, "resolve">;
  onProgress?: (done: number, total: number) => void;
};

/**
 * Checks what a print run would get wrong: web pictures that will not load, picture rules that match nothing, and text that
 * does not fit. Returns plain sentences, one per kind of problem; an empty list means ready to print.
 */
export async function preflight(input: PreflightInput): Promise<string[]> {
  const urls = new Set<string>();
  const chains: { web: string[]; local: boolean; empty: boolean }[] = [];
  let textProblems = 0;
  let codeProblems = 0;
  for (const index of input.indices) {
    const record = input.records[index];
    const items = input.itemsFor(record, index);
    textProblems += instanceIssues(items, record, input.metaFor(index), input.card).length;
    for (const item of items) {
      if (item.type === "code" && item.code && item.visible !== false && qrProblem(codeText(item.code, record, input.metaFor(index)), item.code.ecc ?? (item.assetId ? "H" : "M"))) codeProblems++;
      if (item.type !== "image" || item.visible === false || !item.imageSource) continue;
      const match = input.resolver.resolve(item, record);
      const chain = [match, ...match.alternates].filter((m) => m.kind !== "none");
      const web = chain.filter((m) => m.url && isWebUrl(m.url)).map((m) => m.url!);
      web.forEach((u) => urls.add(u));
      chains.push({ web, local: chain.some((m) => m.asset) || !!item.fallbackAssetId, empty: chain.length === 0 });
    }
  }
  const check = await checkImageUrls([...urls], input.onProgress ?? (() => {}));
  const noMatch = chains.filter((c) => c.empty && !c.local).length;
  const brokenWeb = chains.filter((c) => !c.local && c.web.length > 0 && c.web.every((u) => check.failed.has(u))).length;
  return [
    brokenWeb && `${brokenWeb} web picture${brokenWeb === 1 ? "" : "s"} couldn’t be loaded`,
    noMatch && `${noMatch} picture${noMatch === 1 ? "" : "s"} ${noMatch === 1 ? "has" : "have"} no match`,
    textProblems && `${textProblems} text${textProblems === 1 ? "" : "s"} ${textProblems === 1 ? "doesn’t" : "don’t"} fit ${textProblems === 1 ? "its" : "their"} box`,
    codeProblems && `${codeProblems} QR code${codeProblems === 1 ? "" : "s"} ${codeProblems === 1 ? "has" : "have"} text too long to scan`,
  ].filter(Boolean) as string[];
}

/** The question asked before printing with problems. */
export const preflightQuestion = (problems: string[]) =>
  `Before printing:\n\n• ${problems.join("\n• ")}\n\nAffected pictures will print blank (or show the placeholder) and long text will spill or be cut off.\n\nPrint anyway?\n(Cancel, then use “Review matches”, “Check text fit” or “Save web pictures to the library”.)`;
