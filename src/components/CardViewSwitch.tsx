import { Maximize, Scan, Sparkles } from "lucide-react";
import type { CardView } from "../lib/cardView";
import { finishLabel, type Finish } from "../lib/finish";

/**
 * The switch on the canvas: bleed or face, and, when the template has a finish, a third view that shows it as a physical thing
 * (named for it: Button, Card, Sticker, Badge).
 */
export function CardViewSwitch({ value, finish, onChange }: { value: CardView; finish: Finish; onChange: (view: CardView) => void }) {
  const options: { value: CardView; label: string; title: string; icon: React.ReactNode }[] = [
    { value: "bleed", label: "Bleed", title: "Everything that prints, out to the cut line. Past the finished edge it is faded", icon: <Maximize size={14} /> },
    { value: "face", label: "Face", title: "The finished front only, without the part that wraps around the edge", icon: <Scan size={14} /> },
  ];
  if (finish !== "plain") options.push({ value: "finish", label: finishLabel(finish), title: `The face as a physical ${finishLabel(finish).toLowerCase()}, with its edge and shading (never printed)`, icon: <Sparkles size={14} /> });
  return (
    <div className="card-view-switch" role="group" aria-label="How the card is shown">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} className={value === o.value ? "active" : ""} title={o.title} onClick={() => onChange(o.value)}>{o.icon}<span>{o.label}</span></button>
      ))}
    </div>
  );
}
