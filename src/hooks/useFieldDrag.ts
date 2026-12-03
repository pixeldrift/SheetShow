import { useRef, useState } from "react";

export type FieldDragState = { field: string; x: number; y: number; grab: { dx: number; dy: number; w: number } | null };

type Options = {
  /** Whether the object with this id can take the dragged field (a text object). */
  canTarget: (itemId: string) => boolean;
  /** The drag ended over the canvas at this point; place the field (or template) there. */
  onDrop: (field: string, clientX: number, clientY: number) => void;
  /** After a drop: reveal the result (close overlay drawers on a phone). */
  onDropped: () => void;
};

/**
 * Dragging a field chip from the drawer onto the canvas with a mouse, a touch long-press or sideways swipe, or a pen.
 * Owns the floating chip and the highlighted drop target; the editor decides what a drop does.
 */
export function useFieldDrag(options: Options) {
  const [fieldDrag, setFieldDrag] = useState<FieldDragState | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const justDragged = useRef(false);
  const latest = useRef(options);
  latest.current = options;

  const startFieldDrag = (field: string, event: React.PointerEvent) => {
    const options = latest.current;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const { pointerId, clientX: startX, clientY: startY } = event;
    const touch = event.pointerType !== "mouse";
    // A chip from the Fields drawer travels as itself, held at the same spot you grabbed it.
    const source = event.currentTarget as HTMLElement;
    const chip = source.classList.contains("field-row") ? source.getBoundingClientRect() : null;
    const grab = chip ? { dx: startX - chip.left, dy: startY - chip.top, w: chip.width } : null;
    let active = false;
    const begin = () => { active = true; setFieldDrag({ field, x: startX, y: startY, grab }); navigator.vibrate?.(8); };
    const timer = touch ? window.setTimeout(begin, 260) : undefined;
    const blockScroll = (e: TouchEvent) => { if (active) e.preventDefault(); };
    const cleanup = () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("touchmove", blockScroll);
      setFieldDrag(null);
      setDropTargetId(null);
    };
    function move(e: PointerEvent) {
      if (e.pointerId !== pointerId) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (!active && Math.hypot(dx, dy) > (touch ? 8 : 5)) {
        // On a touch screen a mostly sideways swipe picks the chip up straight away (the list only scrolls up and down, so the browser
        // leaves a sideways gesture alone); moving up or down first means the person is scrolling the list.
        if (touch && !(Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.5)) { cleanup(); return; }
        begin();
      }
      if (active) {
        setFieldDrag({ field, x: e.clientX, y: e.clientY, grab });
        const over = document.elementFromPoint(e.clientX, e.clientY);
        const id = over?.closest(".viewport") ? over.closest("[data-item-id]")?.getAttribute("data-item-id") : null;
        setDropTargetId(!field.startsWith("@tpl:") && id && options.canTarget(id) ? id : null);
      }
    }
    function end(e: PointerEvent) {
      if (e.pointerId !== pointerId) return;
      const wasActive = active;
      cleanup();
      if (!wasActive) return;
      if (e.type === "pointerup") {
        options.onDrop(field, e.clientX, e.clientY);
        options.onDropped();
      }
      justDragged.current = true; // swallow the click that follows a drag
      window.setTimeout(() => { justDragged.current = false; }, 60);
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    window.addEventListener("touchmove", blockScroll, { passive: false });
  };

  return { fieldDrag, dropTargetId, justDragged, startFieldDrag };
}
