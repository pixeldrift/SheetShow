import { askConfirm } from "../lib/ask";
import { useEffect, useState } from "react";
import { preflight, preflightQuestion, type PreflightInput } from "../lib/preflight";

export type PrintKind = null | "sheets" | "calibration";

/**
 * Printing: check everything first, mount the sheets to print, open the browser's print dialog, then unmount.
 * `check` describes what to verify; `setStatus` shows progress to the person.
 */
export function usePrint(setStatus: (status: null | { text: string; kind: "info"; busy: boolean }) => void) {
  const [printing, setPrinting] = useState<PrintKind>(null);
  const printNow = async (check: PreflightInput) => {
    if (printing) { window.print(); return; }
    setStatus({ text: "Checking pictures and text before printing…", kind: "info", busy: true });
    const problems = await preflight({ ...check, onProgress: (done, total) => setStatus({ text: `Checking web pictures… ${done} of ${total}`, kind: "info", busy: true }) });
    setStatus(null);
    if (problems.length && !(await askConfirm({ title: "Print anyway?", message: preflightQuestion(problems), confirmLabel: "Print anyway" }))) return;
    setPrinting("sheets");
  };
  /** Test page for printer calibration (crosshairs 1" from each edge, outlines of every label). */
  const printCalibration = () => { if (!printing) setPrinting("calibration"); };
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(null);
    window.addEventListener("afterprint", done);
    const timer = window.setTimeout(() => window.print(), 150);
    return () => { window.removeEventListener("afterprint", done); window.clearTimeout(timer); };
  }, [printing]);
  return { printing, printNow, printCalibration };
}
