import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import type { CodeSpec } from "../types";
import type { RecordRow } from "../types";
import { CODE_ENTRIES, CODE_KINDS, type CodeKind } from "../lib/codeContent";
import { codeAudit } from "../lib/codeText";
import { CodeEntry } from "./CodeEntry";

type Choice = CodeKind | "barcode";
const CHOICES: { id: Choice; label: string; hint: string }[] = [
  ...CODE_KINDS.map((k) => ({ id: k.id as Choice, label: k.label, hint: k.hint })),
  { id: "barcode", label: "Barcode", hint: "Code 128 for scanners and inventory" },
];

/**
 * Steps for setting up a code: what it does, whether it is the same on every card or different for each record, then its entries
 * with a live look at what the first records will say. It only fills in the same fields Properties edits by hand.
 */
export function CodeWizard({ initial, columns, records, hasLogo, onDone, onCancel }: { initial: CodeSpec; columns: string[]; records: RecordRow[]; hasLogo: boolean; onDone: (spec: CodeSpec) => void; onCancel: () => void }) {
  const [spec, setSpec] = useState<CodeSpec>(initial);
  const [step, setStep] = useState(0);
  const [varies, setVaries] = useState(false);
  const choice: Choice = spec.symbology === "code128" ? "barcode" : spec.content.kind;
  const entries = choice === "barcode" ? [{ key: "value" as const, label: "Text or number", placeholder: "12345" }] : CODE_ENTRIES[choice];
  const hasData = columns.length > 0 && records.length > 0;
  const audit = useMemo(() => codeAudit(spec, records, hasLogo), [spec, records, hasLogo]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const pick = (c: Choice) => {
    const next: CodeSpec = c === "barcode"
      ? { ...spec, symbology: "code128", content: { kind: "text", value: "" }, showText: true }
      : { ...spec, symbology: "qr", content: { kind: c } };
    setSpec(next);
    setStep(hasData ? 1 : 2);
  };
  const last = 2;
  const back = () => setStep(step === 2 && !hasData ? 0 : step - 1);
  const problems = [
    audit.blank > 0 && `${audit.blank} of ${audit.total} records would have an empty code`,
    audit.duplicate > 0 && varies && `${audit.duplicate} records share the same code`,
    audit.unscannable > 0 && `${audit.unscannable} can’t be scanned (text too long or not allowed)`,
  ].filter(Boolean) as string[];

  return (
    <div className="dialog-scrim" onPointerDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="dialog code-wizard" role="dialog" aria-modal="true" aria-labelledby="code-wizard-title">
        <div className="dialog-head">
          <div><h2 id="code-wizard-title">Set up your code</h2><p>Step {step + 1} of {hasData ? 3 : 2}</p></div>
          <button className="icon-button" aria-label="Close" onClick={onCancel}><X size={17} /></button>
        </div>
        <div className="dialog-body">
          {step === 0 && (
            <>
              <p className="hint first">What should it do when someone scans it?</p>
              <div className="code-choices">
                {CHOICES.map((c) => (
                  <button key={c.id} type="button" className={`code-choice${choice === c.id ? " active" : ""}`} onClick={() => pick(c.id)}><strong>{c.label}</strong><small>{c.hint}</small></button>
                ))}
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <p className="hint first">Should every card get the same code, or a different one for each record?</p>
              <div className="code-choices one">
                <button type="button" className={`code-choice${!varies ? " active" : ""}`} onClick={() => { setVaries(false); setStep(2); }}><strong>The same on every card</strong><small>One address, one Wi-Fi network, one number</small></button>
                <button type="button" className={`code-choice${varies ? " active" : ""}`} onClick={() => { setVaries(true); setStep(2); }}><strong>Different for each record</strong><small>Built from your data, like a link with each person’s ID</small></button>
              </div>
            </>
          )}
          {step === 2 && (
            <>
              {varies && <p className="hint first">Type what stays the same, and use <strong>+ Add a column</strong> where each record differs. For a web address, type the start (like https://example.com/) and add the column after it.</p>}
              {entries.map((e) => (
                <CodeEntry key={e.key} label={e.label} value={spec.content[e.key] as string | undefined} placeholder={e.placeholder} multiline={"multiline" in e ? e.multiline : false} columns={varies ? columns : []} onChange={(v) => setSpec({ ...spec, content: { ...spec.content, [e.key]: v } })} />
              ))}
              {choice === "wifi" && (
                <label className="code-entry"><span className="code-entry-label">Security</span>
                  <select className="text-input" value={spec.content.security ?? "WPA"} onChange={(e) => setSpec({ ...spec, content: { ...spec.content, security: e.target.value as "WPA" | "WEP" | "none" } })}>
                    <option value="WPA">WPA / WPA2</option><option value="WEP">WEP</option><option value="none">None</option>
                  </select>
                </label>
              )}
              <div className="code-preview">
                <strong>{varies ? `Your first ${audit.samples.length} records` : "It will say"}</strong>
                {(varies ? audit.samples : audit.samples.slice(0, 1)).map((s, i) => <code key={i}>{s || "(empty)"}</code>)}
              </div>
              {problems.map((p) => <p key={p} className="hint warn">{p}</p>)}
            </>
          )}
        </div>
        <div className="dialog-foot">
          {step > 0 ? <button className="button" onClick={back}><ArrowLeft size={14} /> Back</button> : <button className="button" onClick={onCancel}>Skip</button>}
          {step === last && <span className="spacer" />}
          {step === last && <button className="button button-primary" onClick={() => onDone(spec)}>Done</button>}
          {step < last && step > 0 && <span className="spacer" />}
          {step === 0 && <><span className="spacer" /><span className="hint">Pick one to continue <ArrowRight size={12} /></span></>}
        </div>
      </div>
    </div>
  );
}
