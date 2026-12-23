import { PointerEvent as ReactPointerEvent, ReactNode, RefObject, useEffect, useRef, useState } from "react";
import type { Guide, View } from "../types";
import { PX_PER_IN, clamp } from "../lib/data";
import { Ruler } from "./Ruler";

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 4;

type Props = {
  containerRef: RefObject<HTMLDivElement>;
  view: View;
  onView: (patch: Partial<View>) => void;
  widthIn: number;
  heightIn: number;
  showRulers: boolean;
  /** The smallest zoom allowed. Lower than the usual minimum when the content is very large. */
  minZoom?: number;
  /** Bleed in inches (template page): the rulers and guide lines sit outside it, and guides may be placed within it. */
  bleedIn?: number;
  guides: Guide[];
  /** The guide picked for deleting (Delete key, its × button, or the right-click menu). */
  selectedGuide?: string | null;
  onSelectGuide?: (id: string | null) => void;
  /** Right-click on a guide or on empty canvas (mouse only). */
  onContextMenu?: (event: React.MouseEvent, target: { kind: "guide"; id: string } | { kind: "canvas" }) => void;
  onGuides: (update: (guides: Guide[]) => Guide[]) => void;
  onRulerDoubleClick: () => void;
  onBackgroundClick: () => void;
  /** Drag on empty space draws a selection box (otherwise it pans). Shift always does this. */
  marqueeMode?: boolean;
  /** The hand tool: a drag anywhere moves the canvas, like holding the spacebar. */
  panTool?: boolean;
  onMarquee?: (box: { x: number; y: number; w: number; h: number }, additive: boolean) => void;
  /** Page content, laid out at 96px per inch. The viewport scales it. */
  children: ReactNode;
  /** Rendered in the page's coordinate space beneath the guides, e.g. for the edit SVG. */
  paperClassName?: string;
};

type Gesture =
  | { kind: "pan"; pointerId: number; startX: number; startY: number; panX: number; panY: number; moved: boolean }
  | { kind: "marquee"; pointerId: number; startX: number; startY: number; additive: boolean; moved: boolean }


/**
 * Pan / zoom surface. The page is centered in the viewport and offset by `view.pan`,
 * so a pan of (0, 0) is always "centered" regardless of drawer state or zoom.
 */
export function Viewport({ minZoom = MIN_ZOOM, containerRef, view, onView, widthIn, heightIn, showRulers, bleedIn = 0, guides, selectedGuide, onSelectGuide, onContextMenu, onGuides, onRulerDoubleClick, onBackgroundClick, marqueeMode, panTool, onMarquee, children, paperClassName }: Props) {
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<Gesture | null>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  // The window size, so the rulers can span it and stay in view at any zoom.
  const [host, setHost] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const read = () => setHost({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [containerRef]);
  const viewRef = useRef(view);
  viewRef.current = view;
  const panToolRef = useRef(!!panTool);
  panToolRef.current = !!panTool;
  const minRef = useRef(minZoom);
  minRef.current = minZoom;

  const paperW = widthIn * PX_PER_IN * view.zoom;
  const paperH = heightIn * PX_PER_IN * view.zoom;

  // Wheel / trackpad: pinch (ctrl+wheel) zooms, plain wheel pans. Needs a non-passive listener.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if ((event.target as HTMLElement).closest("[data-scroll]")) return;
      event.preventDefault();
      const current = viewRef.current;
      if (event.ctrlKey || event.metaKey) {
        // Zoom about the pointer: the spot of the page under it stays under it.
        const zoom = clamp(current.zoom * Math.exp(-event.deltaY * 0.01), minRef.current, MAX_ZOOM);
        const box = el.getBoundingClientRect(), cx = box.left + box.width / 2, cy = box.top + box.height / 2;
        const qx = (event.clientX - cx - current.pan.x) / current.zoom, qy = (event.clientY - cy - current.pan.y) / current.zoom;
        onView({ zoom, pan: { x: event.clientX - cx - qx * zoom, y: event.clientY - cy - qy * zoom } });
      } else {
        onView({ pan: { x: current.pan.x - event.deltaX, y: current.pan.y - event.deltaY } });
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [containerRef, onView]);

  // ── Two fingers, anywhere on the canvas (over objects too): drag to pan, pinch to zoom ──
  // This runs before objects see the touch, and the second finger never reaches them, so nothing on the page is moved by accident.
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const twoFingers = useRef<{ dist: number; zoom: number; mid: { x: number; y: number }; pan: { x: number; y: number } } | null>(null);
  const midOf = () => { const [a, b] = [...touches.current.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }; };
  // ── Spacebar (desktop): hold it and drag anywhere, even over objects, to move the canvas ──
  const spaceDown = useRef(false);
  const [spaceHeld, setSpaceHeld] = useState(false);
  useEffect(() => {
    const typing = (t: EventTarget | null) => { const el = t as HTMLElement | null; return !!el && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable); };
    const visible = () => !!containerRef.current && containerRef.current.getClientRects().length > 0 && !document.querySelector(".dialog-scrim, .tour-layer");
    const down = (e: KeyboardEvent) => { if (e.code !== "Space" || typing(e.target) || !visible()) return; e.preventDefault(); if (!spaceDown.current) { spaceDown.current = true; setSpaceHeld(true); } };
    const up = (e: KeyboardEvent) => { if (e.code !== "Space" || !spaceDown.current) return; e.preventDefault(); spaceDown.current = false; setSpaceHeld(false); };
    const reset = () => { spaceDown.current = false; setSpaceHeld(false); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", reset);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", reset); };
  }, [containerRef]);
  const onPointerDownCapture = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((spaceDown.current || panToolRef.current) && event.pointerType !== "touch" && event.button === 0 && !(event.target as HTMLElement).closest("[data-no-pan]")) {
      // Space is held: this press moves the canvas and never reaches the objects under it.
      event.stopPropagation(); event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      gesture.current = { kind: "pan", pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, panX: viewRef.current.pan.x, panY: viewRef.current.pan.y, moved: true };
      return;
    }
    if (event.pointerType !== "touch" || (event.target as HTMLElement).closest("[data-no-pan]")) return;
    touches.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (touches.current.size < 2) return;
    event.stopPropagation();
    if (touches.current.size === 2) {
      window.dispatchEvent(new Event("canvas-multitouch")); // a drag the first finger had started is dropped
      gesture.current = null; setMarquee(null);
      const m = midOf();
      twoFingers.current = { dist: m.dist, zoom: viewRef.current.zoom, mid: { x: m.x, y: m.y }, pan: { ...viewRef.current.pan } };
    }
  };
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (!touches.current.has(e.pointerId)) return;
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const start = twoFingers.current, host = containerRef.current;
      if (!start || touches.current.size !== 2 || !host) return;
      const m = midOf(), box = host.getBoundingClientRect();
      const zoom = clamp(start.zoom * (m.dist / start.dist), minRef.current, MAX_ZOOM);
      // the spot of the page that was under the fingers stays under them, whatever the zoom does
      const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
      const qx = (start.mid.x - cx - start.pan.x) / start.zoom, qy = (start.mid.y - cy - start.pan.y) / start.zoom;
      onView({ zoom, pan: { x: m.x - cx - qx * zoom, y: m.y - cy - qy * zoom } });
    };
    const end = (e: PointerEvent) => {
      if (!touches.current.delete(e.pointerId)) return;
      if (touches.current.size < 2) twoFingers.current = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", end); };
  }, [containerRef, onView]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("[data-no-pan]")) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (twoFingers.current) return; // two fingers are panning and zooming: nothing else starts
    if ((marqueeMode || event.shiftKey) && onMarquee) {
      gesture.current = { kind: "marquee", pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, additive: event.shiftKey || !!marqueeMode, moved: false };
    } else {
      gesture.current = { kind: "pan", pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, panX: view.pan.x, panY: view.pan.y, moved: false };
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const g = gesture.current;
    if (!g) return;
    if (g.kind === "marquee") {
      if (g.pointerId !== event.pointerId) return;
      if (!g.moved && Math.hypot(event.clientX - g.startX, event.clientY - g.startY) < 4) return;
      g.moved = true;
      const host = containerRef.current!.getBoundingClientRect();
      setMarquee({ x: Math.min(g.startX, event.clientX) - host.left, y: Math.min(g.startY, event.clientY) - host.top, w: Math.abs(event.clientX - g.startX), h: Math.abs(event.clientY - g.startY) });
    } else if (g.pointerId === event.pointerId) {
      const dx = event.clientX - g.startX;
      const dy = event.clientY - g.startY;
      if (!g.moved && Math.hypot(dx, dy) < 4) return;
      g.moved = true;
      onView({ pan: { x: g.panX + dx, y: g.panY + dy } });
    }
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.delete(event.pointerId);
    const g = gesture.current;
    if (g?.kind === "marquee" && g.moved && event.type === "pointerup" && onMarquee) {
      const a = pageInches(g.startX, g.startY), b = pageInches(event.clientX, event.clientY);
      onMarquee({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }, g.additive);
    }
    setMarquee(null);
    const wasTap = (g?.kind === "pan" || g?.kind === "marquee") && !g.moved && event.type === "pointerup";
    const remaining = [...pointers.current.entries()];
    if (remaining.length === 1) {
      const [pointerId, point] = remaining[0];
      gesture.current = { kind: "pan", pointerId, startX: point.x, startY: point.y, panX: viewRef.current.pan.x, panY: viewRef.current.pan.y, moved: true };
    } else {
      gesture.current = null;
    }
    if (wasTap) onBackgroundClick();
  };

  /** Pointer → position in inches on the page, based on the page's current on-screen rect. */
  const pageInches = (clientX: number, clientY: number) => {
    const rect = paperRef.current!.getBoundingClientRect();
    const scale = PX_PER_IN * viewRef.current.zoom;
    return { x: (clientX - rect.left) / scale, y: (clientY - rect.top) / scale };
  };

  /** Drag a guide with window-level listeners so it survives leaving the page. Dropping it back on its ruler deletes it. */
  const dragGuide = (id: string, axis: "x" | "y") => {
    const move = (event: PointerEvent) => {
      const p = pageInches(event.clientX, event.clientY);
      const position = axis === "x" ? p.x : p.y;
      onGuides((current) => current.map((g) => (g.id === id ? { ...g, position } : g)));
    };
    const up = (event: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      const p = pageInches(event.clientX, event.clientY);
      const box = containerRef.current?.getBoundingClientRect();
      const onRuler = !!box && (axis === "x" ? event.clientX < box.left + 20 : event.clientY < box.top + 20);
      if (onRuler || (axis === "x" ? p.x : p.y) < -bleedIn) onGuides((current) => current.filter((g) => g.id !== id));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const startGuideFromRuler = (event: ReactPointerEvent<HTMLDivElement>, axis: "x" | "y") => {
    event.preventDefault();
    event.stopPropagation();
    const id = crypto.randomUUID();
    const p = pageInches(event.clientX, event.clientY);
    onGuides((current) => [...current, { id, axis, position: Math.max(-bleedIn, axis === "x" ? p.x : p.y) }]);
    dragGuide(id, axis);
  };

  return (
    <div
      ref={containerRef}
      className={spaceHeld || panTool ? "viewport space-pan" : "viewport"}
      onPointerDownCapture={onPointerDownCapture}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onContextMenu={(e) => { if (onContextMenu && (e.nativeEvent as PointerEvent).pointerType !== "touch") { e.preventDefault(); onContextMenu(e, { kind: "canvas" }); } }}
    >
      {(() => {
        // The × for the picked guide rides along the ruler edge in window coordinates, so it stays in reach however far the page is panned.
        const g = guides.find((x) => x.id === selectedGuide);
        if (!g) return null;
        const ppi = PX_PER_IN * view.zoom;
        const along = g.axis === "x" ? host.w / 2 + view.pan.x - paperW / 2 + g.position * ppi : host.h / 2 + view.pan.y - paperH / 2 + g.position * ppi;
        const pos = g.axis === "x" ? { left: Math.max(30, Math.min(host.w - 30, along)) - 11, top: 28 } : { top: Math.max(30, Math.min(host.h - 30, along)) - 11, left: 28 };
        return <button type="button" className="guide-delete" style={pos} data-no-pan aria-label="Delete guide" title="Delete guide" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onGuides((current) => current.filter((x) => x.id !== g.id)); onSelectGuide?.(null); }}>×</button>;
      })()}
      {showRulers && <div className="ruler-corner" />}
      {showRulers && <Ruler axis="x" origin={host.w / 2 + view.pan.x - paperW / 2} span={host.w} zoom={view.zoom} onPointerDown={(e) => startGuideFromRuler(e, "y")} onDoubleClick={onRulerDoubleClick} />}
      {showRulers && <Ruler axis="y" origin={host.h / 2 + view.pan.y - paperH / 2} span={host.h} zoom={view.zoom} onPointerDown={(e) => startGuideFromRuler(e, "x")} onDoubleClick={onRulerDoubleClick} />}
      {marquee && <div className="marquee" style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h }} />}
      <div className="stage" style={{ transform: `translate(calc(-50% + ${view.pan.x}px), calc(-50% + ${view.pan.y}px))`, width: paperW, height: paperH, ["--bleed" as string]: `${bleedIn * PX_PER_IN * view.zoom}px` }}>
        {/* Paper sits above the rulers so content dragged outside the page remains visible over them. */}
        <div ref={paperRef} className={`paper ${paperClassName ?? ""}`} style={{ width: paperW, height: paperH }}>
          <div className="paper-content" style={{ width: widthIn * PX_PER_IN, height: heightIn * PX_PER_IN, transform: `scale(${view.zoom})` }}>
            {children}
          </div>
          {guides.map((guide) => (
            <div
              key={guide.id}
              data-no-pan
              className={`guide guide-${guide.axis}${selectedGuide === guide.id ? " selected" : ""}`}
              style={guide.axis === "x" ? { left: guide.position * PX_PER_IN * view.zoom } : { top: guide.position * PX_PER_IN * view.zoom }}
              onPointerDown={(event) => { event.stopPropagation(); event.preventDefault(); onSelectGuide?.(guide.id); dragGuide(guide.id, guide.axis); }}
              onContextMenu={(e) => { if (onContextMenu && (e.nativeEvent as PointerEvent).pointerType !== "touch") { e.preventDefault(); e.stopPropagation(); onSelectGuide?.(guide.id); onContextMenu(e, { kind: "guide", id: guide.id }); } }}
              onDoubleClick={() => onGuides((current) => current.filter((g) => g.id !== guide.id))}
              title="Click to select · drag to move · Delete removes it"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

