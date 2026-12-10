import { prettyField } from "../lib/data";

/** One entry of a code: a text box, and a menu that adds a column's value to it ({{column}}) so each record can differ. */
export function CodeEntry({ label, value, onChange, columns, placeholder, multiline }: { label: string; value?: string; onChange: (v: string) => void; columns: string[]; placeholder?: string; multiline?: boolean }) {
  return (
    <div className="code-entry">
      <span className="code-entry-label">{label}</span>
      {multiline
        ? <textarea className="text-input" rows={3} value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        : <input className="text-input" value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}
      {columns.length > 0 && (
        <select className="text-input code-column" aria-label={`Add a column to ${label}`} value="" onChange={(e) => { if (e.target.value) onChange(`${value ?? ""}{{${e.target.value}}}`); }}>
          <option value="">+ Add a column…</option>
          {columns.map((c) => <option key={c} value={c}>{prettyField(c)}</option>)}
        </select>
      )}
    </div>
  );
}
