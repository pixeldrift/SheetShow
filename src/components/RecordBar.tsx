import { Spark } from "./Spark";
import { Braces, ChevronLeft, ChevronRight, ChevronUp, PencilLine, Rows3, Variable } from "lucide-react";

type Props = {
  label: string; position: number; total: number;
  /** The current record's values as one line of text, so you can see the template really is linked to this data. */
  preview: string;
  onStep: (delta: number) => void;
  drawerOpen: boolean; onToggleDrawer: () => void;
  /** Show {field} names instead of values (template view only). */
  showNames?: boolean; onToggleNames?: () => void;
  /** This record has manual overrides (or is being edited that way). `off` = switched back to the template version. */
  override?: { editing: boolean; peeking: boolean } | null;
};

export function RecordBar({ label, position, total, preview, onStep, drawerOpen, onToggleDrawer, showNames, onToggleNames, override }: Props) {
  return (
    <div className="record-bar">
      <button className="record-peek" onClick={onToggleDrawer} aria-expanded={drawerOpen} aria-label="Show all records" title="Tap to open the full list of records and pick one to preview">
        <span className={override ? "record-icon override" : "record-icon"}>{override ? <PencilLine size={15} /> : <Rows3 size={15} />}</span>
        <span className="peek-text">
          <span className="peek-label">{label} {position} of {total} · linked data{override && <strong className="peek-override"> · {override.peeking ? "previewing the original" : override.editing ? "override mode · this record only" : "this record has an override"}</strong>}</span>
          <span className="peek-values" title={preview}>{preview || "No data in this record"}</span>
        </span>
        <ChevronUp size={15} className={drawerOpen ? "peek-chevron open" : "peek-chevron"} />
      </button>
      <div className="record-controls">
        <button className="tool-button" aria-label={`Previous ${label.toLowerCase()}`} onClick={() => onStep(-1)} disabled={position <= 1}><ChevronLeft size={17} /></button>
        <div className="record-select"><strong>{String(position).padStart(2, "0")}</strong><span>/ {total}</span></div>
        <button className="tool-button" aria-label={`Next ${label.toLowerCase()}`} onClick={() => onStep(1)} disabled={position >= total}><ChevronRight size={17} /></button>
      </div>
      {onToggleNames && (
        <button className="tool-button toggle names-toggle" aria-pressed={!!showNames} onClick={onToggleNames} title={showNames ? "Showing field names. Switch back to the record's values" : "Show field names instead of values, to see what is variable"} aria-label="Show field names"><Spark id="names" title="See what is variable" text="Shows field names instead of values, so you can see which parts of the card change from record to record." />
          {showNames ? <Braces size={16} /> : <Variable size={16} />}
        </button>
      )}
    </div>
  );
}
