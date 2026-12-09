import { CircleDot, Maximize, Scan } from "lucide-react";
import type { CardView } from "../lib/cardView";

const OPTIONS: { value: CardView; label: string; title: string; icon: React.ReactNode; roundOnly?: boolean }[] = [
  { value: "bleed", label: "Bleed", title: "Everything that prints, out to the cut line. Past the finished edge it is faded", icon: <Maximize size={14} /> },
  { value: "face", label: "Face", title: "The finished front only, without the part that wraps around the edge", icon: <Scan size={14} /> },
  { value: "button", label: "Button", title: "The face with a bevel and highlight, as it looks pressed into a pin", icon: <CircleDot size={14} />, roundOnly: true },
];

/** The switch on the canvas: two views for a rectangle (bleed or face), three for a round template (and the button look). */
export function CardViewSwitch({ value, round, onChange }: { value: CardView; round: boolean; onChange: (view: CardView) => void }) {
  return (
    <div className="card-view-switch" role="group" aria-label="How the card is shown">
      {OPTIONS.filter((o) => round || !o.roundOnly).map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} className={value === o.value ? "active" : ""} title={o.title} onClick={() => onChange(o.value)}>{o.icon}<span>{o.label}</span></button>
      ))}
    </div>
  );
}
