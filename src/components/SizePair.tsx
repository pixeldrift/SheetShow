import { Link2, Link2Off } from "lucide-react";
import { NumberField, Pair } from "./Fields";

type Props = {
  width: number | undefined; height: number | undefined;
  /** Both sides at once, so a locked ratio moves them together. */
  onChange: (change: { width?: number; height?: number }) => void;
  locked: boolean; onLock: (locked: boolean) => void;
  widthLabel?: string; heightLabel?: string;
  min?: number; step?: number; unit?: string; places?: number;
  widthProp?: string; heightProp?: string;
};

/** Width and height side by side with a link between them: linked, changing one side changes the other to keep the shape. */
export function SizePair({ width, height, onChange, locked, onLock, widthLabel = "Width", heightLabel = "Height", min = 0.01, step = 0.05, unit, places, widthProp, heightProp }: Props) {
  // With several objects of different sizes selected there is no one shape to keep, so the link is off.
  const ratio = width && height && Number.isFinite(width) && Number.isFinite(height) ? width / height : undefined;
  const on = locked && ratio !== undefined;
  const setW = (n: number) => onChange(on ? { width: n, height: n / ratio! } : { width: n });
  const setH = (n: number) => onChange(on ? { width: n * ratio!, height: n } : { height: n });
  return (
    <div className="size-pair">
      <Pair label={widthLabel} prop={widthProp}><NumberField value={width as number} min={min} step={step} unit={unit} places={places} onChange={setW} /></Pair>
      <button type="button" className={on ? "link-toggle on" : "link-toggle"} disabled={ratio === undefined} aria-pressed={on} aria-label="Lock aspect ratio" title={on ? "Aspect ratio locked" : "Lock aspect ratio"} onClick={() => onLock(!locked)}>
        {on ? <Link2 size={16} /> : <Link2Off size={16} />}
      </button>
      <Pair label={heightLabel} prop={heightProp}><NumberField value={height as number} min={min} step={step} unit={unit} places={places} onChange={setH} /></Pair>
    </div>
  );
}
