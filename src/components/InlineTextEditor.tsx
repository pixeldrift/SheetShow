import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { TokenEditor, type TokenEditorHandle } from "./TokenEditor";
import type { DesignItem, TextRun } from "../types";
import type { TextSel } from "./inspector/types";
import { PX_PER_IN } from "../lib/data";
import { fontStack } from "../lib/fonts";
import { paddingsOf } from "../lib/shape";
import { spacingPx } from "../lib/text";
import { DESIGN } from "../lib/designColors";

type Props = {
  item: DesignItem;
  svgRef: RefObject<SVGSVGElement>;
  zoom: number;
  draft: string;
  runs?: TextRun[];
  sel: TextSel | null;
  onSelect: (sel: TextSel | null) => void;
  onChange: (draft: string, runs?: TextRun[]) => void;
  /** Leaving the box (tapping elsewhere) saves. */
  onCommit: () => void;
  /** Escape throws the edit away. */
  onCancel: () => void;
  /** Field names, so unknown ones are flagged. */
  fields: string[];
  /** The type size (px at 100%) the canvas draws this object at, so editing never changes it. */
  fontPx?: number;
};

/**
 * Edits a text object right on the canvas, over the object itself. Linked text is shown as its {{field}} tokens
 * while editing (the preview is paused), so field names and your own wording can be mixed.
 */
export function InlineTextEditor({ item, svgRef, zoom, draft, runs, sel, onSelect, onChange, onCommit, onCancel, fields, fontPx }: Props) {
  const ref = useRef<TokenEditorHandle>(null);
  const cancelled = useRef(false);
  const mountedAt = useRef(Date.now());
  useEffect(() => { const t = window.setTimeout(() => ref.current?.focus("select"), 0); return () => window.clearTimeout(t); }, []);
  // Pressing anywhere outside the box saves (the canvas swallows pointer presses, so blur alone would never fire).
  useEffect(() => {
    const away = (e: PointerEvent) => { const target = e.target as Node; if (ref.current?.element?.contains(target) || (target as HTMLElement).closest?.(".token-mode-toggle, .right-panel, [data-keep-edit]")) return; if (Date.now() - mountedAt.current > 450 && !cancelled.current) { cancelled.current = true; onCommit(); } };
    window.addEventListener("pointerdown", away, true);
    return () => window.removeEventListener("pointerdown", away, true);
  });
  

  const size = ((fontPx ?? (item.fontSize ?? 12) * 96 / 72)) * zoom;
  // The canvas puts the first baseline at top padding + 1.15 × type size; a text field puts it wherever the font's own spacing says.
  // Measure the field's baseline once per size and nudge the top padding so the words stay exactly where they were.
  const [nudge, setNudge] = useState(0);
  const family = fontStack(item.fontFamily), weight = item.weight ?? 500, italic = !!item.italic, lh = item.lineHeight ?? 1.2;
  useLayoutEffect(() => {
    const probe = document.createElement("div");
    probe.style.cssText = `position:fixed;left:-9999px;top:0;visibility:hidden;white-space:pre;padding:0;font-family:${family};font-size:${size}px;font-weight:${weight};font-style:${italic ? "italic" : "normal"};line-height:${lh}`;
    probe.innerHTML = 'M<span style="display:inline-block;width:0;height:0;vertical-align:baseline"></span>';
    document.body.appendChild(probe);
    const baseline = (probe.lastElementChild as HTMLElement).getBoundingClientRect().top - probe.getBoundingClientRect().top;
    probe.remove();
    const wanted = 1.15 * size;
    setNudge(Number.isFinite(baseline) ? wanted - baseline : 0);
  }, [family, size, weight, italic, lh]);

  const svg = svgRef.current;
  if (!svg) return null;
  const rect = svg.getBoundingClientRect();
  const scale = PX_PER_IN * zoom;
  const [pt, pr, pb, pl] = paddingsOf(item).map((v) => v * scale);
  const left = rect.left + item.x * scale, top = rect.top + item.y * scale;
  return (
    <>
      <TokenEditor
        ref={ref}
        className="inline-editor"
        ariaLabel="Edit text"
        value={draft}
        runs={runs} fontScale={zoom} hold={sel?.id === item.id ? [sel.from, sel.to] : null}
        onSelect={(r) => onSelect(r && r[1] > r[0] ? { id: item.id, from: r[0], to: r[1] } : null)}
        onChange={onChange}
        mode="text" /* on the canvas tokens stay plain, color-coded text; chips are left for the Properties box */
        fields={fields}
        onBlur={() => {
          if (cancelled.current) return;
          // A touch double-tap is followed by a synthesized mouse press that would blur us straight away: hold on to focus for a moment.
          if (Date.now() - mountedAt.current < 450) { ref.current?.focus(); return; }
          cancelled.current = true;
          onCommit();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") { e.preventDefault(); cancelled.current = true; onCancel(); }
          else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); ref.current?.blur(); }
        }}
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          position: "fixed", left, top, width: Math.max(item.w * scale, 60), minHeight: item.h * scale,
          padding: `${pt + nudge}px ${pr}px ${Math.max(0, pb - nudge)}px ${pl}px`,
          fontFamily: fontStack(item.fontFamily), fontSize: size, fontWeight: item.weight ?? 500, fontStyle: item.italic ? "italic" : "normal",
          textDecoration: item.underline ? "underline" : undefined, letterSpacing: item.letterSpacing ? `${spacingPx(item) * zoom}px` : undefined, fontKerning: item.kerning === false ? "none" : undefined, lineHeight: item.lineHeight ?? 1.2, color: item.color ?? DESIGN.ink, textAlign: item.align ?? "left",
          transform: item.rotation ? `rotate(${item.rotation}deg)` : undefined, transformOrigin: "center",
          whiteSpace: item.wrap === false ? "pre" : "pre-wrap",
        }}
      />
    </>
  );
}
