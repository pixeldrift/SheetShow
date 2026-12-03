import { useState } from "react";
import { ChevronDown, CircleHelp, Link2Off, Type } from "lucide-react";
import { fieldDisplayName, specialFields } from "../../lib/data";
import { Section } from "../Fields";
import { mergeIssues } from "../../lib/merge";
import { TokenEditor } from "../TokenEditor";
import { TokenModeToggle } from "../TokenModeToggle";
import { useTokenMode } from "../../lib/tokenMode";
import type { ObjectCtx } from "./objectContext";

export function ContentSection({ c }: { c: ObjectCtx }) {
  const { item, multi, tx, patch, imageTools } = c;
  const [tokenMode, toggleTokenMode] = useTokenMode();
  const [tipsOpen, setTipsOpen] = useState(false);
  return (
    <>
          {!multi && <Section title="CONTENT">
            {/* The contents box is always here. Text linked to a field shows that field as a chip, and typing over it turns the link into ordinary text. */}
            <div className="token-box">
              <TokenEditor className="property-input textarea" value={item.field ? `{{${item.field.startsWith("__") ? fieldDisplayName(item.field) : item.field}}}` : item.text ?? ""}
                runs={item.field ? undefined : item.runs} fontScale={0} hold={tx?.sel?.id === item.id ? [tx.sel.from, tx.sel.to] : null}
                onSelect={(r) => tx?.onSelect(r && r[1] > r[0] ? { id: item.id, from: r[0], to: r[1] } : null)}
                onChange={(text, runs) => {
                  if (!item.field) { if (tx) tx.onText(item.id, text, runs); else patch({ text }); return; }
                  const whole = text.trim().match(/^\{\{\s*([^{}|#^/?]+?)\s*\}\}$/);
                  const named = whole && [...imageTools.columns, ...specialFields.map((f) => f.key)].find((f) => f === whole[1] || fieldDisplayName(f).toLowerCase() === whole[1].toLowerCase());
                  if (named) { if (named !== item.field) patch({ field: named, text: fieldDisplayName(named) }); } else patch({ field: undefined, text });
                }}
                mode={item.field ? "chips" : tokenMode} fields={imageTools.columns} ariaLabel="Text" placeholder="Enter text…" />
              <TokenModeToggle mode={tokenMode} onToggle={toggleTokenMode} />
            </div>
            {item.field && (
              <div className="binding-note"><span>Linked to <strong>{fieldDisplayName(item.field)}</strong>. Type to add your own wording around it.</span>
                <button className="link-button" onClick={() => patch({ field: undefined, text: fieldDisplayName(item.field!) })} title="Unlink and keep as static text"><Link2Off size={12} /> Unlink</button></div>
            )}
            {!item.field && (
              <>
                <button type="button" className="help-toggle" aria-expanded={tipsOpen} onClick={() => setTipsOpen((o) => !o)}><CircleHelp size={13} /> Writing tips <ChevronDown size={12} className="help-chevron" /></button>
                {tipsOpen && <div className="help-fold">
                  <p className="hint">Press Enter for a new line. Pick a field in the Fields drawer to link this text, or write your own wording with fields in double braces: <code>{"{{city}}, {{state}} {{zip}}"}</code>. Extra spaces tidy themselves.</p>
                  <p className="hint">Only when there is a value: <code>{"{{first}} {{last}}{{?title}}, {{title}}{{/}}"}</code>. Compare with <code>=</code> <code>!=</code> <code>contains</code> <code>starts</code> <code>ends</code> (add <code>!</code> to negate a word), put <code>~</code> before a quoted value to match loosely (ignoring spaces and punctuation), join with <code>and</code> / <code>or</code>, and use <code>{"{{else}}"}</code>: <code>{"{{?type = \"VIP\"}}★{{else}}·{{/}}"}</code>.</p>
                </div>}
                {mergeIssues(item.text ?? "", imageTools.columns).map((issue) => <p key={issue} className="hint warn">{issue}</p>)}
              </>
            )}
            <label className="check-row"><input type="checkbox" checked={item.wrap !== false} onChange={(e) => patch({ wrap: e.target.checked })} /> Wrap text to the box width</label>
          </Section>}
    </>
  );
}
