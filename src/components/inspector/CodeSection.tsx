import type { DesignItem, CodeSpec } from "../../types";
import { CODE_KINDS, type CodeContent, type CodeKind } from "../../lib/codeContent";
import { MAX_LOGO, contrast, type Ecc, type ModuleShape } from "../../lib/qr";
import { ColorChip, type ImageTools } from "../ItemStyleSections";
import { NumberField, Pair, Section } from "../Fields";
import { codeProblem, codeText } from "../../lib/codeText";
import type { RecordMeta } from "../../types";

type Patch = (patch: Partial<DesignItem>, key?: string) => void;

const text = (value: string | undefined, onChange: (v: string) => void, label: string, placeholder?: string, multiline = false) => (
  <Pair label={label}>
    {multiline
      ? <textarea className="text-input" rows={3} value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      : <input className="text-input" value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}
  </Pair>
);

/** The inspector for a QR code: what it says, how it looks, and the logo in the middle (picked from the image library). */
export function CodeSection({ item, patch, tools }: { item: DesignItem; patch: Patch; tools: ImageTools }) {
  const spec: CodeSpec = item.code ?? { content: { kind: "url" } };
  const c = spec.content;
  const setSpec = (p: Partial<CodeSpec>, key: string) => patch({ code: { ...spec, ...p } }, `code:${item.id}:${key}`);
  const setContent = (p: Partial<CodeContent>, key: string) => setSpec({ content: { ...c, ...p } }, `content:${key}`);
  const logo = tools.library.resolver.assetById(item.assetId);
  const ecc: Ecc = spec.ecc ?? (logo ? "H" : "M");
  const meta: RecordMeta = { recordNumber: 1, pageNumber: 1, recordCount: tools.records.length, pageCount: 1 };
  const said = codeText(spec, tools.record, meta);
  const ratio = contrast(spec.fg ?? "#000000", spec.bg && spec.bg !== "none" ? spec.bg : "#ffffff");
  const fields = tools.columns.length ? "Tip: use {{field}} to change it for every record, like https://example.com/{{ID}}." : "";

  const bar = spec.symbology === "code128";
  const problem = codeProblem(spec, said, !!logo);
  const setSymbology = (symbology: "qr" | "code128") => patch({ code: { ...spec, symbology, content: symbology === "code128" ? { kind: "text", value: c.value ?? "" } : spec.content } }, `code:${item.id}:symbology`);

  return (
    <>
      <Section title="CODE TYPE">
        <div className="segmented" role="group" aria-label="Code type">
          <button className={!bar ? "active" : ""} aria-pressed={!bar} onClick={() => bar && setSymbology("qr")}>QR code</button>
          <button className={bar ? "active" : ""} aria-pressed={bar} onClick={() => !bar && setSymbology("code128")}>Barcode</button>
        </div>
      </Section>
      {bar ? (
      <>
      <Section title="BARCODE CONTENT">
        {text(c.value, (v) => setContent({ value: v }, "value"), "Text or number", "12345")}
        <p className="hint">Letters, digits and common symbols (Code 128). {fields}</p>
        <p className="hint code-says" title={said}>{said ? `Reads as: ${said}` : "Nothing to scan yet."}</p>
        {problem && <p className="hint warn">This text {problem}.</p>}
        <label className="check-row"><input type="checkbox" checked={spec.showText !== false} onChange={(e) => setSpec({ showText: e.target.checked }, "showText")} /> Print the text under the bars</label>
      </Section>
      <Section title="BARCODE LOOK">
        <div className="style-row two">
          <Pair label="Bar color"><ColorChip value={spec.fg ?? "#000000"} fallback="#000000" label="Bar color" onChange={(v) => setSpec({ fg: v }, "fg")} /></Pair>
          <Pair label="Background"><ColorChip value={spec.bg === "none" ? undefined : spec.bg ?? "#ffffff"} fallback="#ffffff" label="Background" onChange={(v) => setSpec({ bg: v }, "bg")} onClear={() => setSpec({ bg: "none" }, "bg")} /></Pair>
        </div>
        {ratio < 4 && <p className="hint warn">Low contrast: many scanners will struggle. Use dark bars on a light background.</p>}
        <p className="hint">Keep the barcode wide enough that each bar is at least about 0.01 inch, and leave blank space on both sides.</p>
      </Section>
      </>
      ) : (
      <>
      <Section title="CODE CONTENT">
        <Pair label="Says">
          <select className="text-input" value={c.kind} onChange={(e) => setContent({ kind: e.target.value as CodeKind }, "kind")}>
            {CODE_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
          </select>
        </Pair>
        {c.kind === "url" && text(c.value, (v) => setContent({ value: v }, "value"), "Web address", "example.com")}
        {c.kind === "text" && text(c.value, (v) => setContent({ value: v }, "value"), "Text", "Anything", true)}
        {c.kind === "phone" && text(c.value, (v) => setContent({ value: v }, "value"), "Phone number", "555 123 4567")}
        {c.kind === "email" && (<>
          {text(c.value, (v) => setContent({ value: v }, "value"), "Email address", "name@example.com")}
          {text(c.subject, (v) => setContent({ subject: v }, "subject"), "Subject")}
          {text(c.body, (v) => setContent({ body: v }, "body"), "Message", undefined, true)}
        </>)}
        {c.kind === "wifi" && (<>
          {text(c.ssid, (v) => setContent({ ssid: v }, "ssid"), "Network name")}
          {text(c.password, (v) => setContent({ password: v }, "password"), "Password")}
          <Pair label="Security">
            <select className="text-input" value={c.security ?? "WPA"} onChange={(e) => setContent({ security: e.target.value as CodeContent["security"] }, "security")}>
              <option value="WPA">WPA / WPA2</option><option value="WEP">WEP</option><option value="none">None</option>
            </select>
          </Pair>
        </>)}
        {c.kind === "contact" && (<>
          {text(c.name, (v) => setContent({ name: v }, "name"), "Name")}
          {text(c.org, (v) => setContent({ org: v }, "org"), "Company")}
          {text(c.title, (v) => setContent({ title: v }, "title"), "Title")}
          {text(c.phone, (v) => setContent({ phone: v }, "phone"), "Phone")}
          {text(c.email, (v) => setContent({ email: v }, "email"), "Email")}
          {text(c.url, (v) => setContent({ url: v }, "url"), "Web address")}
        </>)}
        {problem && <p className="hint warn">This text {problem}. Shorten it or lower the error correction.</p>}
        {said.length > 300 && !problem && <p className="hint warn">A lot of text makes a dense code that is hard to scan at small sizes.</p>}
        {fields && <p className="hint">{fields}</p>}
        <p className="hint code-says" title={said}>{said ? `Scans as: ${said.length > 60 ? said.slice(0, 60) + "…" : said}` : "Nothing to scan yet."}</p>
      </Section>

      <Section title="CODE LOOK">
        <div className="style-row two">
          <Pair label="Code color"><ColorChip value={spec.fg ?? "#000000"} fallback="#000000" label="Code color" onChange={(v) => setSpec({ fg: v }, "fg")} /></Pair>
          <Pair label="Background"><ColorChip value={spec.bg === "none" ? undefined : spec.bg ?? "#ffffff"} fallback="#ffffff" label="Background" onChange={(v) => setSpec({ bg: v }, "bg")} onClear={() => setSpec({ bg: "none" }, "bg")} /></Pair>
        </div>
        {ratio < 4 && <p className="hint warn">Low contrast: many scanners will struggle. Use a darker code on a lighter background.</p>}
        <Pair label="Dots">
          <div className="seg-mini" role="group" aria-label="Dot shape">
            {(["square", "rounded", "dots"] as ModuleShape[]).map((s) => (
              <button key={s} className={(spec.shape ?? "square") === s ? "active" : ""} aria-pressed={(spec.shape ?? "square") === s} onClick={() => setSpec({ shape: s }, "shape")}>{s === "square" ? "Square" : s === "rounded" ? "Soft" : "Round"}</button>
            ))}
          </div>
        </Pair>
        <Pair label="Error correction">
          <select className="text-input" value={ecc} onChange={(e) => setSpec({ ecc: e.target.value as Ecc }, "ecc")}>
            <option value="L">Low (smallest code)</option><option value="M">Medium</option><option value="Q">Quartile</option><option value="H">High (best with a logo)</option>
          </select>
        </Pair>
      </Section>

      <Section title="LOGO IN THE MIDDLE">
        <div className="picture-row">
          <div className="picture-thumb">{logo ? <img src={tools.library.urlFor(logo.id)} alt="" /> : null}</div>
          <div className="picture-meta"><strong>{logo?.name ?? "No logo"}</strong>
            <button className="link-button" onClick={() => tools.onChoose(item.id, "asset")}>{logo ? "Replace…" : "Choose…"}</button>
            {logo && <button className="link-button" onClick={() => patch({ assetId: undefined })}>Remove</button>}</div>
        </div>
        {logo && (
          <>
            <Pair label="Logo size"><NumberField value={Math.round(Math.min(spec.logoSize ?? 0.2, MAX_LOGO[ecc]) * 100)} min={5} max={Math.round(MAX_LOGO[ecc] * 100)} step={1} places={0} unit="%" onChange={(n) => setSpec({ logoSize: n / 100 }, "logoSize")} /></Pair>
            {ecc === "L" && <p className="hint warn">Choose Medium or High error correction to leave room for a logo.</p>}
            <p className="hint">Always test-scan a printed sample.</p>
          </>
        )}
      </Section>
      </>
      )}
    </>
  );
}
