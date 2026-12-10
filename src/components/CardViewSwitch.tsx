import type { CardView } from "../lib/cardView";
import type { Finish } from "../lib/finish";

const icon = { width: 13, height: 13, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinejoin: "round" as const, "aria-hidden": true };
/** A solid box inside a dashed one: the finished edge and the bleed around it. */
const BleedIcon = () => <svg {...icon}><rect x="1.2" y="1.2" width="13.6" height="13.6" rx="1.5" strokeDasharray="2 1.6" /><rect x="4.4" y="4.4" width="7.2" height="7.2" rx="0.6" /></svg>;
/** Just the finished face: a solid box. */
const FaceIcon = () => <svg {...icon}><rect x="2.5" y="2.5" width="11" height="11" rx="1" /></svg>;
/** A flat card seen in perspective with a very thin edge. */
const MockupIcon = () => <svg {...icon}><path d="M5 3.2h8.2l-1.9 7.6H3.1z" /><path d="M3.1 10.8v1.9h8.2v-1.9M11.3 12.7l1.9-7.6" strokeWidth="1.1" /></svg>;

/**
 * The switch on the canvas: bleed or face, and, when the template has a finish, a third view that shows it as a physical thing
 * (called Mockup for every kind of template).
 */
export function CardViewSwitch({ value, finish, onChange }: { value: CardView; finish: Finish; onChange: (view: CardView) => void }) {
  const options: { value: CardView; label: string; title: string; icon: React.ReactNode }[] = [
    { value: "bleed", label: "Bleed", title: "Everything that prints, out to the cut line. Past the finished edge it is faded", icon: <BleedIcon /> },
    { value: "face", label: "Face", title: "The finished front only, without the part that wraps around the edge", icon: <FaceIcon /> },
  ];
  if (finish !== "plain") options.push({ value: "finish", label: "Mockup", title: "The face as a physical object, in perspective with a little thickness, edge and shading (never printed)", icon: <MockupIcon /> });
  return (
    <div className="card-view-switch" role="group" aria-label="How the card is shown">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} className={value === o.value ? "active" : ""} title={o.title} onClick={() => onChange(o.value)}>{o.icon}<span>{o.label}</span></button>
      ))}
    </div>
  );
}
