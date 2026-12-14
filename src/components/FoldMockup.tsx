import { useEffect, useRef, useState } from "react";
import type { RecordMeta, RecordRow } from "../types";
import { PX_PER_IN } from "../lib/data";
import type { Fold, FoldFace, FoldView } from "../lib/fold";
import type { Finish } from "../lib/finish";
import type { InstanceInfo } from "./SheetView";
import { TemplateThumbnail } from "./ItemShape";

type Props = {
  fold: Fold;
  views: FoldView[];
  record: RecordRow;
  index: number;
  meta: RecordMeta;
  width: number;
  height: number;
  instanceFor: (record: RecordRow, index: number, slot: number, variantId?: string) => InstanceInfo;
  finish?: Finish;
  radius?: number;
};

const useBox = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 800, h: 600 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, box] as const;
};

/**
 * A folded piece shown as it would look in your hands: each view is a figure, side by side, because the pieces can't be turned
 * around. The panels are the live artwork, tilted with CSS 3-D, so they stay sharp and follow your edits.
 */
export function FoldMockup({ fold, views, record, index, meta, width, height, instanceFor, finish, radius }: Props) {
  const [ref, box] = useBox();
  const narrow = box.w < 560;
  const spanIn = (v: FoldView) => (v.shape === "open" ? v.faces.length * width * 1.04 : v.shape === "tent" ? width * 1.35 : width * 1.1);
  const total = views.reduce((sum, v) => sum + spanIn(v), 0) + (views.length - 1) * 0.5;
  const s = narrow
    ? Math.min(1.2, (box.w * 0.84) / (Math.max(...views.map(spanIn)) * PX_PER_IN))
    : Math.min(1.3, (box.w * 0.8) / (total * PX_PER_IN), (box.h * 0.7) / (height * PX_PER_IN * (fold === "tent" ? 1.2 : 1.35)));
  const fw = width * PX_PER_IN * s, fh = height * PX_PER_IN * s;

  const art = (face: FoldFace) => {
    const info = instanceFor(record, index, 0, face.variantId);
    return (
      <div className="fold-art" style={{ width: fw, height: fh }}>
        <div style={{ width: width * PX_PER_IN, height: height * PX_PER_IN, transform: `scale(${s})`, transformOrigin: "0 0", position: "relative" }}>
          <TemplateThumbnail items={info.items} record={record} width={width} height={height} finish={finish} radius={radius} meta={meta} quiet />
        </div>
      </div>
    );
  };

  const figure = (v: FoldView) => {
    if (v.shape === "tent") {
      const lean = 9, d = fh * Math.sin((lean * Math.PI) / 180);
      const yaw = v.id === "front" ? -34 : 34;
      return (
        <div className="fold-scene" style={{ height: fh * 1.12, width: fw * 1.35 }}>
          <div className="fold-ground" style={{ width: fw * 1.15 }} />
          <div className="fold-body" style={{ width: fw, height: fh, transform: `rotateY(${yaw}deg)` }}>
            <div className="fold-panel paper" style={{ width: fw, height: fh, transform: `translateZ(${-d}px) rotateX(${-lean}deg)` }} />
            <div className="fold-panel" style={{ width: fw, height: fh, transform: `translateZ(${d}px) rotateX(${lean}deg)` }}>{art(v.faces[0])}</div>
          </div>
        </div>
      );
    }
    if (v.shape === "open") {
      const stacked = fold === "top";
      return (
        <div className="fold-scene" style={{ height: stacked ? fh * 2.05 : fh * 1.1 }}>
          <div className={stacked ? "fold-body open stacked" : "fold-body open"} style={{ width: stacked ? fw : fw * 2, height: stacked ? fh * 2 : fh }}>
            {v.faces.map((f, i) => (
              <div key={i} className="fold-panel" style={{ width: fw, height: fh, transform: stacked ? `rotateX(${i === 0 ? -24 : 24}deg)` : `rotateY(${i === 0 ? 30 : -30}deg)`, transformOrigin: stacked ? (i === 0 ? "50% 100%" : "50% 0") : (i === 0 ? "100% 50%" : "0 50%") }}>{art(f)}</div>
            ))}
          </div>
        </div>
      );
    }
    const spine = v.spine ?? "left";
    const tilt = spine === "top" ? "rotateX(26deg)" : spine === "left" ? "rotateY(-30deg) rotateX(3deg)" : "rotateY(30deg) rotateX(3deg)";
    return (
      <div className="fold-scene" style={{ height: fh * 1.1 }}>
        <div className={`fold-body spine-${spine}`} style={{ width: fw, height: fh, transform: tilt, transformOrigin: spine === "top" ? "50% 0" : spine === "left" ? "0 50%" : "100% 50%" }}>
          <div className="fold-panel" style={{ width: fw, height: fh }}>{art(v.faces[0])}</div>
        </div>
      </div>
    );
  };

  return (
    <div ref={ref} className={narrow ? "fold-stage narrow" : "fold-stage"} role="group" aria-label="The folded piece, shown from each side">
      {views.map((v) => (
        <figure key={v.id} className="fold-fig">
          {figure(v)}
          <figcaption>{v.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}
