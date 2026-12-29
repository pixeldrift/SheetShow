import { useRef, useState } from "react";
import { ChevronDown, Shapes, Image as ImageIcon, TextCursorInput, Square } from "lucide-react";
import { defaultImageSource } from "../../lib/images";
import type { ObjectCtx } from "./objectContext";
import { DESIGN } from "../../lib/designColors";

export function ConvertRow({ c }: { c: ObjectCtx }) {
  const { item, multi, patch, imageTools } = c;
  const [convertAt, setConvertAt] = useState<{ x: number; y: number; w: number } | null>(null);
  const convertRef = useRef<HTMLButtonElement>(null);
  const convert = (action: () => void) => { setConvertAt(null); action(); };
  if (c.multi || c.item.type === "line") return null;
  return (
    <>
      {!multi && item.type !== "line" && <div className="convert-row">
        <button ref={convertRef} className="button wide with-chevron" aria-haspopup="menu" aria-expanded={!!convertAt} onClick={() => { const r = convertRef.current?.getBoundingClientRect(); setConvertAt(convertAt || !r ? null : { x: r.left, y: r.bottom + 4, w: r.width }); }}>
          <Shapes size={14} /> Convert to… <ChevronDown size={13} className="caret" />
        </button>
        {convertAt && (
          <>
            <div className="menu-scrim" onClick={() => setConvertAt(null)} />
            <div className="menu" role="menu" style={{ position: "fixed", left: convertAt.x, top: convertAt.y, minWidth: convertAt.w }}>
              {item.type !== "rect" && <button role="menuitem" onClick={() => convert(() => patch({ type: "rect", text: undefined, field: undefined, imageSource: undefined, assetId: undefined }, `kind:${item.id}`))}><Square size={14} /> <span>Shape</span></button>}
              {item.type !== "text" && <button role="menuitem" onClick={() => convert(() => patch({ type: "text", text: item.text ?? "Text", fontSize: item.fontSize ?? 11, color: item.color ?? DESIGN.ink, weight: item.weight ?? 500, wrap: true, padding: item.padding ?? 0.08, imageSource: undefined, assetId: undefined }, `kind:${item.id}`))}><TextCursorInput size={14} /> <span>Text box</span></button>}
              {item.type !== "image" && <button role="menuitem" onClick={() => convert(() => patch({ type: "image", imageSource: defaultImageSource(imageTools.columns), text: undefined, field: undefined }, `kind:${item.id}`))}><ImageIcon size={14} /> <span>Photo box</span></button>}
            </div>
          </>
        )}
      </div>}
    </>
  );
}
