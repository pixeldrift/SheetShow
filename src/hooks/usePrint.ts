import { askConfirm } from "../lib/ask";
import { useEffect, useState } from "react";
import { pdfFromPrintRun, deliverPdf } from "../lib/pdfExport";
import { preflight, preflightQuestion, type PreflightInput } from "../lib/preflight";

export type PrintKind = null | "sheets" | "calibration" | "pdf";

/**
 * Printing: check everything first, mount the sheets to print, open the browser's print dialog, then unmount.
 * `check` describes what to verify; `setStatus` shows progress to the person.
 */
export function usePrint(setStatus: (status: null | { text: string; kind: "info" | "ok" | "warn"; busy: boolean }) => void, fileName = "SheetShow") {
  const [printing, setPrinting] = useState<PrintKind>(null);
  const printNow = async (check: PreflightInput) => {
    if (printing) { window.print(); return; }
    setStatus({ text: "Checking pictures and text before printing…", kind: "info", busy: true });
    const problems = await preflight({ ...check, onProgress: (done, total) => setStatus({ text: `Checking web pictures… ${done} of ${total}`, kind: "info", busy: true }) });
    setStatus(null);
    if (problems.length && !(await askConfirm({ title: "Print anyway?", message: preflightQuestion(problems), confirmLabel: "Print anyway" }))) return;
    // Phone browsers only open the print window for a tap that just happened, and the checks above can take a while: ask for a fresh tap.
    if (window.matchMedia("(pointer: coarse)").matches && !(await askConfirm({ title: "Ready to print", message: "Your browser opens the print window only from a tap. In the print window, choose Save as PDF for a PDF with real text. If it doesn’t appear, the Picture PDF button saves a file instead.", confirmLabel: "Open print window" }))) return;
    setPrinting("sheets");
  };
  /** Saves a PDF file (no print dialog, so it works on phones and in installed apps too). */
  const savePdf = async (check: PreflightInput) => {
    if (printing) return;
    setStatus({ text: "Checking pictures and text…", kind: "info", busy: true });
    const problems = await preflight({ ...check, onProgress: (done, total) => setStatus({ text: `Checking web pictures… ${done} of ${total}`, kind: "info", busy: true }) });
    setStatus(null);
    if (problems.length && !(await askConfirm({ title: "Save anyway?", message: preflightQuestion(problems), confirmLabel: "Save anyway" }))) return;
    setPrinting("pdf");
  };
  /** Test page for printer calibration (crosshairs 1" from each edge, outlines of every label). */
  const printCalibration = () => { if (!printing) setPrinting("calibration"); };
  useEffect(() => {
    if (printing !== "pdf") return;
    let live = true;
    (async () => {
      await new Promise((r) => window.setTimeout(r, 400)); // let the pages mount and their pictures load
      try {
        const root = document.querySelector(".print-root");
        if (!root) throw new Error("The pages were not ready.");
        const blob = await pdfFromPrintRun(root, (n, total) => live && setStatus({ text: `Making the picture PDF… page ${Math.min(n + 1, total)} of ${total}`, kind: "info", busy: true }));
        const how = await deliverPdf(blob, `${fileName.replace(/[\\/:*?"<>|]+/g, " ").trim() || "SheetShow"} (picture).pdf`);
        setStatus(how === "cancelled" ? null : { text: how === "shared" ? "Picture PDF ready." : "Picture PDF saved to your downloads.", kind: "ok", busy: false });
      } catch (e) {
        setStatus({ text: `Couldn’t make the picture PDF: ${(e as Error).message}. Try Print and choose Save as PDF.`, kind: "warn", busy: false });
      } finally { if (live) setPrinting(null); }
    })();
    return () => { live = false; };
  }, [printing]);
  useEffect(() => {
    if (!printing || printing === "pdf") return;
    const done = () => setPrinting(null);
    window.addEventListener("afterprint", done);
    const timer = window.setTimeout(() => window.print(), 60);
    return () => { window.removeEventListener("afterprint", done); window.clearTimeout(timer); };
  }, [printing]);
  return { printing, printNow, savePdf, printCalibration };
}
