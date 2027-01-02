import { PointerEvent, RefObject, useEffect, useRef, useState } from "react";
import { isVariable } from "../lib/instances";
import type { DesignItem, Guide, RecordMeta, RecordRow, Template } from "../types";
import { PX_PER_IN, round } from "../lib/data";
import { copyBoxes } from "../lib/repeater";
import { aabb, boundsOf, centerOf, rotateAbout, type Box, type Transform } from "../lib/align";
import { useCardShape } from "./CardShape";
import { FinishOverlay } from "./FinishOverlay";
import { GlossSheen } from "./GlossSheen";
import { ShirtBackdrop } from "./ShirtBackdrop";
import type { Finish } from "../lib/finish";
import { ItemShape, OVERRIDE, itemFrame } from "./ItemShape";
import { linePoints, lineFromPoints, type Pt } from "../lib/line";
import { drawnSize, panCrop, reframe, visibleCrop, type Crop, type Size } from "../lib/crop";
import { smartSnap, type SnapLine, type SnapOptions } from "../lib/smartSnap";
import { DESIGN } from "../lib/designColors";
import { UI } from "../lib/uiColors";

type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";
const HANDLES: Handle[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
const BASE_ANGLE: Record<Handle, number> = { e: 0, se: 45, s: 90, sw: 135, w: 180, nw: 225, n: 270, ne: 315 };
/** A circular arrow, so the rotation handle reads as "turn" rather than "grab". */
const ROTATE_CURSOR = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#fff" stroke-width="4.5"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3.5v4.5h-4.5"/></g><g stroke="#2b2f2c" stroke-width="2"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3.5v4.5h-4.5"/></g></svg>')}") 12 12, alias`;
/** Resize cursor that follows the item's rotation. */
const cursorFor = (handle: Handle, rotation: number) =>
  (["ew-resize", "nwse-resize", "ns-resize", "nesw-resize"] as const)[((Math.round(((BASE_ANGLE[handle] + rotation) % 180 + 180) % 180 / 45)) % 4)];

type Props = {
  items: DesignItem[];
  record: RecordRow;
  meta: RecordMeta;
  width: number;
  height: number;
  zoom: number;
  selectedIds: string[];
  /** Override editing: a small control beside the selected object (only for objects fed by the data), or the way out while editing. */
  override?: { active: boolean; /** Looking at the original while overriding (view only). */ peek?: boolean; onToggle: () => void; onPeek?: (on: boolean) => void } | null;
  showGrid: boolean;
  /** Inner safe area in inches: drawn as a dashed guide, never printed. */
  margins?: { top: number; right: number; bottom: number; left: number };
  /** Bleed in inches: artwork may run this far past the trim edge. */
  bleed?: number;
  /** Whether the bleed is drawn (faded, with its edge line) while designing; in the print preview, whether artwork past the finished edge shows. */
  showBleed?: boolean;
  /** Draw the physical look (button bevel, card edge, sticker gloss, badge slot) over the face. */
  finish?: Finish;
  /** What the card prints on (a color), drawn behind the artwork and never printed. */
  material?: string;
  shirt?: Template["shirt"];
  /** Draw a plastic sheen over the face (preview only). */
  glossy?: boolean;
  /** Corner radius of the face in inches (face and finish views). */
  radius?: number;
  snap: boolean;
  /** Which kinds of snapping are on (while `snap`, the master switch, is on). */
  snapOptions: SnapOptions;
  /** A text object a dragged field would link to if dropped now: drawn with a highlighted border and a link badge. */
  dropTargetId?: string | null;
  /** Texts that will cause trouble for some records (cut off, off the card, out of a visible box): each gets a warning icon you can tap. */
  warnings?: Map<string, { index: number; kind: string }[]>;
  onWarning?: (itemId: string, clientX: number, clientY: number) => void;
  guides: Guide[];
  /** Tapping toggles selection (multi-select mode) instead of replacing it. */
  multi: boolean;
  /** When true, editing is paused and the output is clipped to the template. */
  preview: boolean;
  /** Show {field} names instead of values. */
  rawFields?: boolean;
  svgRef: RefObject<SVGSVGElement>;
  onSelect: (ids: string[]) => void;
  onMove: (updates: { id: string; x: number; y: number }[]) => void;
  onResize: (id: string, box: Box) => void;
  onRotate: (id: string, degrees: number) => void;
  onRotateGroup: (updates: Transform[]) => void;
  /** Resizing a selection of several objects (or a group): new boxes, and font sizes when scaling proportionally. */
  onScaleGroup: (updates: { id: string; x: number; y: number; w: number; h: number; fontSize?: number }[]) => void;
  onDragEnd: () => void;
  /** Double-tap on a text object: edit its words right on the canvas. */
  onEditText?: (id: string) => void;
  /** Double-click a repeater of your own objects: step inside it to edit what it repeats. */
  onEditRepeater?: (id: string) => void;
  /** A faded repeater drawn behind the objects while one is being edited, so its other copies show. */
  /** Right-click on an object (mouse only). */
  onItemContextMenu?: (event: React.MouseEvent, item: DesignItem) => void;
  /** The template grows or shrinks with each record: drawn in design view as striped edges and a minimum-size line. */
  grow?: Template["grow"];
  underlay?: DesignItem | null;
  /** While stepping inside a group or repeater: the only objects that can be touched (the rest are faded and out of reach). */
  isolate?: Set<string> | null;
  /** Inside a repeater its objects move together (they are one design repeated); inside a group each is picked on its own. */
  isolateTogether?: boolean;
  /** Double-click a member of a group to step inside the group. */
  onEditGroup?: (groupId: string, itemId: string) => void;
  /** While inside a group: what is picked together with an object (its inner group), and the inner group a double-click steps into. */
  isolateUnit?: (item: DesignItem) => string[] | null;
  groupBelow?: (item: DesignItem) => string | undefined;
  /** The picture being cropped: its edges move while the picture stays put, and dragging inside slides the picture. */
  cropId?: string | null;
  onCrop?: (id: string, patch: Partial<DesignItem>) => void;
};

type Drag =
  | { kind: "move"; primary: string; startX: number; startY: number; origins: Map<string, { x: number; y: number }>; w: number; h: number; box: Box; targets: Box[]; spacing?: Box[]; began?: boolean }
  | { kind: "resize"; id: string; handle: Handle; startX: number; startY: number; box: Box; rotation: number; keepAspect: boolean; targets: Box[] }
  | { kind: "crop-edge"; id: string; handle: Handle; startX: number; startY: number; frame: { x: number; y: number; w: number; h: number; rotation: number }; size: Size; vis: Crop }
  | { kind: "crop-pan"; id: string; startX: number; startY: number; frame: { x: number; y: number; w: number; h: number; rotation: number }; size: Size; vis: Crop }
  | { kind: "line-end"; id: string; which: "a" | "b"; fixed: Pt }
  | { kind: "rotate"; id: string }
  | { kind: "scale-group"; handle: Handle; startX: number; startY: number; box: Box; origins: DesignItem[]; keepAspect: boolean }
  | { kind: "rotate-group"; origins: DesignItem[]; center: { x: number; y: number }; startAngle: number };

/** Pointer-down handlers call preventDefault (to avoid text selection and scrolling), which also stops the browser
 *  from blurring a focused inspector field, so keyboard shortcuts would keep going into that field. Blur it ourselves. */
const releaseFocus = () => {
  const active = document.activeElement as HTMLElement | null;
  if (active && (/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.isContentEditable)) active.blur();
};

const SNAP_STEP = 0.05;
const GUIDE_REACH = 0.08;
const MIN_SIZE = 0.05;

/** Editable template canvas. Items may be dragged anywhere, including past the template edge and over the rulers. */
export function TemplateStage({ cropId, onCrop, items, record, meta, width, height, zoom, selectedIds, override, showGrid, margins, bleed: bleedFull = 0, showBleed = true, finish, material, shirt, glossy, radius = 0, snap, snapOptions, dropTargetId, warnings, onWarning, guides, multi, preview, rawFields, svgRef, onSelect, onMove, onResize, onRotate, onRotateGroup, onScaleGroup, onDragEnd, onEditText, onEditRepeater, underlay, grow, isolate, isolateTogether, isolateUnit, groupBelow, onEditGroup, onItemContextMenu }: Props) {
  const isRound = useCardShape() === "round";
  const bleed = showBleed ? bleedFull : 0; // hidden: nothing is drawn past the finished edge in the preview
  const drag = useRef<Drag | null>(null);
  const lastTap = useRef<{ id: string; at: number } | null>(null);
  /** A double-click on a grouped object picks just that object, but only once the pointer is released without having moved (otherwise it was a quick click-and-drag of the group). */
  const pendingToggle = useRef<string[] | null>(null);
  const pendingSingle = useRef<string | null>(null);
  const scale = PX_PER_IN * zoom;
  const wantKeyboard = useRef(false);
  const summonKeyboard = () => {
    if (!wantKeyboard.current) return;
    const editor = document.querySelector<HTMLElement>(".inline-editor");
    if (editor) { editor.focus({ preventScroll: true }); wantKeyboard.current = false; }
  };
  // A second finger on the canvas means pan and zoom: drop any drag the first finger had started.
  useEffect(() => {
    const cancel = () => { drag.current = null; pendingSingle.current = null; setSnapLines([]); };
    window.addEventListener("canvas-multitouch", cancel);
    return () => window.removeEventListener("canvas-multitouch", cancel);
  }, []);
  /** Smart-snap guide lines shown while dragging. */
  const [snapLines, setSnapLines] = useState<SnapLine[]>([]);
  /** An item's box as drawn (text can be taller than its box), including rotation. */
  const framedBox = (item: DesignItem): Box => aabb(item.type === "text" ? { ...item, h: itemFrame(item, record, meta, rawFields).h / PX_PER_IN } : item);
  /** Everything a dragged object can snap to: the page, and every other visible, non-reference object. */
  const snapTargets = (exclude: string[]): Box[] => [
    ...(snapOptions.page ? [{ x: 0, y: 0, w: width, h: height }] : []),
    ...(snapOptions.page && bleed > 0 ? [{ x: -bleed, y: -bleed, w: width + bleed * 2, h: height + bleed * 2 }] : []),
    ...(snapOptions.margins && margins && (margins.top || margins.right || margins.bottom || margins.left)
      ? [{ x: margins.left, y: margins.top, w: Math.max(0, width - margins.left - margins.right), h: Math.max(0, height - margins.top - margins.bottom) }] : []),
    ...(snapOptions.objects ? items.filter((i) => i.visible !== false && !i.reference && !exclude.includes(i.id)).flatMap((i) => [framedBox(i), ...copyBoxes(i)]) : []),
  ];
  /** Objects that equal-spacing snapping measures gaps against. */
  const spacingTargets = (exclude: string[]): Box[] | undefined =>
    snapOptions.spacing ? items.filter((i) => i.visible !== false && !i.reference && !exclude.includes(i.id)).flatMap((i) => [framedBox(i), ...copyBoxes(i)]) : undefined;
  const guideLines = snapOptions.guides
    ? { x: guides.filter((g) => g.axis === "x").map((g) => g.position), y: guides.filter((g) => g.axis === "y").map((g) => g.position) }
    : { x: [] as number[], y: [] as number[] };
  const gridOn = showGrid && snapOptions.grid;
  const reach = 6 / scale; // snapping pulls from 6 screen pixels away, at any zoom

  /** Grid snapping, used only while the grid is showing. */
  const gridSnap = (value: number) => Math.round(value / SNAP_STEP) * SNAP_STEP;

  const cropStart = (item: DesignItem) => {
    const size = drawnSize(item.id);
    if (!size) return null;
    return { size, vis: visibleCrop(item.crop, size, item.w, item.h, item.imageFit ?? "cover"), frame: { x: item.x, y: item.y, w: item.w, h: item.h, rotation: item.rotation ?? 0 } };
  };

  const startMove = (event: PointerEvent<SVGGElement>, item: DesignItem) => {
    event.stopPropagation();
    releaseFocus();
    if (cropId === item.id) {
      // Cropping: dragging the picture slides it inside its frame.
      const c = cropStart(item);
      if (c) { event.preventDefault(); drag.current = { kind: "crop-pan", id: item.id, startX: event.clientX, startY: event.clientY, ...c }; (event.currentTarget as SVGGElement).setPointerCapture(event.pointerId); }
      return;
    }
    const toggle = multi || event.shiftKey || event.metaKey || event.ctrlKey;
    // Clicking a grouped object selects its whole group; Alt-click, or a double-click on a selected one, picks just that object.
    const now = Date.now();
    const doubleTap = !!lastTap.current && lastTap.current.id === item.id && now - lastTap.current.at < 400;
    lastTap.current = { id: item.id, at: now };
    const unit = isolate && !isolateTogether ? isolateUnit?.(item) ?? null : null; // inside a group, an object picks its inner group (or itself)
    const justThis = !!item.groupId && (event.altKey || (!!isolate && !isolateTogether));
    // Double-tap a text object (one that is already selected on its own) to edit its words in place.
    if (doubleTap && item.type === "text" && !item.locked && !(multi || event.shiftKey || event.metaKey || event.ctrlKey) && selectedIds.length === 1 && selectedIds[0] === item.id && onEditText) {
      event.preventDefault();
      lastTap.current = null;
      wantKeyboard.current = true; // the phone's keyboard only opens from a touch event, so the editor is focused again when this tap lifts
      onEditText(item.id);
      return;
    }
    if (doubleTap && item.type === "repeater" && item.repeater?.shape === "objects" && !item.locked && !(multi || event.shiftKey || event.metaKey || event.ctrlKey) && onEditRepeater) {
      event.preventDefault();
      lastTap.current = null;
      onEditRepeater(item.id);
      return;
    }
    const stepInto = isolate ? groupBelow?.(item) : item.groupId;
    if (doubleTap && stepInto && !item.locked && !(multi || event.shiftKey || event.metaKey || event.ctrlKey) && onEditGroup) {
      event.preventDefault();
      lastTap.current = null;
      onEditGroup(stepInto, item.id);
      return;
    }
    pendingSingle.current = item.groupId && doubleTap && selectedIds.includes(item.id) && !toggle ? item.id : null;
    const base = isolate && isolateTogether ? [...isolate] : justThis ? (event.altKey ? [item.id] : unit ?? [item.id]) : items.filter((i) => i.visible !== false && (item.groupId ? i.groupId === item.groupId : i.id === item.id)).map((i) => i.id);
    // Shift-click adds to or removes from the selection, and Shift-drag also moves it along one axis, so a Shift press that
    // moves keeps the selection (adding the object if it was not in it), and one that stays put toggles it on release.
    const shiftOnly = event.shiftKey && !multi && !event.metaKey && !event.ctrlKey && !item.locked;
    const allIn = base.every((id) => selectedIds.includes(id));
    let ids: string[];
    if (toggle && !shiftOnly) {
      onSelect(allIn ? selectedIds.filter((id) => !base.includes(id)) : [...new Set([...selectedIds, ...base])]);
      return;
    } else if (shiftOnly) {
      ids = allIn ? selectedIds : [...new Set([...selectedIds, ...base])];
      if (!allIn) onSelect(ids); else pendingToggle.current = base;
    } else {
      ids = selectedIds.includes(item.id) && !justThis ? selectedIds : base;
      if (ids !== selectedIds) onSelect(ids);
    }
    const movable = items.filter((candidate) => ids.includes(candidate.id) && !candidate.locked);
    if (!movable.length || item.locked) return;
    event.preventDefault();
    drag.current = { kind: "move", primary: item.id, startX: event.clientX, startY: event.clientY, w: item.w, h: item.h, origins: new Map(movable.map((m) => [m.id, { x: m.x, y: m.y }])), box: boundsOf(movable.map((m) => ({ ...m, ...(m.type === "text" ? { h: itemFrame(m, record, meta, rawFields).h / PX_PER_IN } : {}) }))), targets: snapTargets(movable.map((m) => m.id)), spacing: spacingTargets(movable.map((m) => m.id)) };
    (event.currentTarget as SVGGElement).setPointerCapture(event.pointerId);
  };

  const startResize = (event: PointerEvent<SVGElement>, item: DesignItem, handle: Handle) => {
    event.stopPropagation();
    releaseFocus();
    event.preventDefault();
    if (cropId === item.id) {
      // Cropping: the frame's edge moves and the picture stays where it is.
      const c = cropStart(item);
      if (c) { drag.current = { kind: "crop-edge", id: item.id, handle, startX: event.clientX, startY: event.clientY, ...c }; (event.currentTarget as SVGElement).setPointerCapture(event.pointerId); }
      return;
    }
    const corner = handle.length === 2;
    const frame = itemFrame(item, record, meta, rawFields); // start from what's drawn, which can be taller than item.h for wrapped text
    drag.current = { kind: "resize", id: item.id, handle, startX: event.clientX, startY: event.clientY, box: { x: item.x, y: item.y, w: item.w, h: frame.h / PX_PER_IN }, rotation: item.rotation ?? 0, keepAspect: corner && ((item.lockAspect ?? item.type === "image") || event.shiftKey), targets: snapTargets([item.id]) };
    (event.currentTarget as SVGElement).setPointerCapture(event.pointerId);
  };

  /** A line: grab one of its two ends and move it anywhere (Shift snaps the angle to 15° steps); the other end stays put. */
  const startLineEnd = (event: PointerEvent<SVGElement>, item: DesignItem, which: "a" | "b") => {
    event.stopPropagation();
    releaseFocus();
    event.preventDefault();
    const pts = linePoints(item);
    drag.current = { kind: "line-end", id: item.id, which, fixed: which === "a" ? pts.b : pts.a };
    (event.currentTarget as SVGElement).setPointerCapture(event.pointerId);
  };

  const startRotate = (event: PointerEvent<SVGElement>, item: DesignItem) => {
    event.stopPropagation();
    releaseFocus();
    event.preventDefault();
    drag.current = { kind: "rotate", id: item.id };
    (event.currentTarget as SVGElement).setPointerCapture(event.pointerId);
  };

  const startScaleGroup = (event: PointerEvent<SVGElement>, handle: Handle, box: Box, members: DesignItem[]) => {
    event.stopPropagation();
    event.preventDefault();
    releaseFocus();
    const origins = items.filter((i) => members.some((m) => m.id === i.id));
    drag.current = { kind: "scale-group", handle, startX: event.clientX, startY: event.clientY, box, origins, keepAspect: handle.length === 2 && !event.shiftKey };
    (event.currentTarget as SVGElement).setPointerCapture(event.pointerId);
  };

  const pointerAngle = (clientX: number, clientY: number, center: { x: number; y: number }) => {
    const rect = svgRef.current!.getBoundingClientRect();
    return (Math.atan2(clientY - (rect.top + center.y * scale), clientX - (rect.left + center.x * scale)) * 180) / Math.PI;
  };

  /** Treats the selection as a temporary group: it turns about the middle of its combined bounds. */
  const startRotateGroup = (event: PointerEvent<SVGElement>, members: DesignItem[]) => {
    event.stopPropagation();
    event.preventDefault();
    releaseFocus();
    const center = centerOf(boundsOf(members));
    drag.current = { kind: "rotate-group", origins: members.map((m) => ({ ...m })), center, startAngle: pointerAngle(event.clientX, event.clientY, center) };
    (event.currentTarget as SVGElement).setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    if (d.kind === "rotate-group") {
      let delta = pointerAngle(event.clientX, event.clientY, d.center) - d.startAngle;
      if (event.shiftKey || snap) delta = Math.round(delta / 15) * 15;
      onRotateGroup(rotateAbout(d.origins, delta, d.center));
      return;
    }
    if (d.kind === "rotate") {
      const item = items.find((candidate) => candidate.id === d.id);
      const rect = svgRef.current?.getBoundingClientRect();
      if (!item || !rect) return;
      const frame = itemFrame(item, record, meta, rawFields);
      const cx = rect.left + (item.x + item.w / 2) * scale, cy = rect.top + (item.y + frame.h / PX_PER_IN / 2) * scale;
      let degrees = (Math.atan2(event.clientY - cy, event.clientX - cx) * 180) / Math.PI + 90; // handle sits above the item
      if (event.shiftKey || snap) degrees = Math.round(degrees / 15) * 15;
      else for (const stop of [0, 90, 180, -90]) if (Math.abs(((degrees - stop + 540) % 360) - 180) < 3) degrees = stop; // gentle magnet at right angles
      onRotate(d.id, round(((degrees + 540) % 360) - 180, 1));
      return;
    }
    if (d.kind === "line-end") {
      const rect = svgRef.current?.getBoundingClientRect();
      const line = items.find((candidate) => candidate.id === d.id);
      if (!rect || !line) return;
      let p = { x: (event.clientX - rect.left) / scale, y: (event.clientY - rect.top) / scale };
      if (event.shiftKey) {
        const ang = Math.round(Math.atan2(p.y - d.fixed.y, p.x - d.fixed.x) / (Math.PI / 12)) * (Math.PI / 12), len = Math.hypot(p.x - d.fixed.x, p.y - d.fixed.y);
        p = { x: d.fixed.x + Math.cos(ang) * len, y: d.fixed.y + Math.sin(ang) * len };
      } else if (snap && !event.ctrlKey && !event.metaKey) {
        const r = smartSnap({ x: p.x, y: p.y, w: 0, h: 0 }, snapTargets([d.id]), guideLines, reach, { x: [0], y: [0] });
        p = { x: p.x + r.dx, y: p.y + r.dy };
        setSnapLines(r.lines);
      }
      onCrop?.(d.id, lineFromPoints(d.which === "a" ? p : d.fixed, d.which === "a" ? d.fixed : p));
      return;
    }
    const dx = (event.clientX - d.startX) / scale;
    const dy = (event.clientY - d.startY) / scale;
    if (d.kind === "crop-edge" || d.kind === "crop-pan") {
      const th = (d.frame.rotation * Math.PI) / 180, co = Math.cos(th), si = Math.sin(th);
      const lx = dx * co + dy * si, ly = -dx * si + dy * co; // the drag, in the picture frame's own axes
      if (d.kind === "crop-pan") onCrop?.(d.id, { crop: panCrop(d.frame, d.size, d.vis, lx, ly) });
      else {
        const trim = { l: d.handle.includes("w") ? lx : 0, r: d.handle.includes("e") ? -lx : 0, t: d.handle.includes("n") ? ly : 0, b: d.handle.includes("s") ? -ly : 0 };
        const next = reframe(d.frame, d.size, d.vis, trim);
        if (next) onCrop?.(d.id, next);
      }
      return;
    }
    if (d.kind === "move") {
      // On a touch screen an object only starts to move after the finger has travelled a few pixels, so a second finger landing for a
      // two-finger pan or zoom doesn't nudge it first.
      if (!d.began) { if (event.pointerType === "touch" && Math.hypot(event.clientX - d.startX, event.clientY - d.startY) < 7) return; d.began = true; }
      if ((pendingSingle.current || pendingToggle.current) && Math.hypot(event.clientX - d.startX, event.clientY - d.startY) > 4) { pendingSingle.current = null; pendingToggle.current = null; }
      const origin = d.origins.get(d.primary) ?? [...d.origins.values()][0];
      // Holding Shift keeps the move to one direction: whichever way the pointer has gone further.
      const lock = event.shiftKey && !d.origins.has("__none__");
      const horizontal = Math.abs(dx) >= Math.abs(dy);
      const mdx = lock && !horizontal ? 0 : dx, mdy = lock && horizontal ? 0 : dy;
      let x = origin.x + mdx, y = origin.y + mdy;
      const smart = snap && !event.ctrlKey && !event.metaKey; // hold Ctrl/⌘ to move freely
      if (smart) {
        // Snap the whole selection's edges and center to other objects, the page and guides; the grid only when it is showing.
        const r = smartSnap({ x: d.box.x + mdx, y: d.box.y + mdy, w: d.box.w, h: d.box.h }, d.targets, guideLines, reach, undefined, d.spacing);
        x += r.dx; y += r.dy;
        if (gridOn && r.dx === 0) x = gridSnap(x);
        if (gridOn && r.dy === 0) y = gridSnap(y);
        setSnapLines(r.lines);
      } else if (snapLines.length) setSnapLines([]);
      const shiftX = x - origin.x, shiftY = y - origin.y;
      onMove([...d.origins].map(([id, o]) => ({ id, x: round(o.x + shiftX), y: round(o.y + shiftY) })));
      return;
    }
    if (d.kind === "scale-group") {
      const { box, handle, origins } = d;
      let w = box.w + (handle.includes("e") ? dx : handle.includes("w") ? -dx : 0);
      let h = box.h + (handle.includes("s") ? dy : handle.includes("n") ? -dy : 0);
      if (d.keepAspect) { const f = Math.max(w / box.w, h / box.h); w = box.w * f; h = box.h * f; }
      w = Math.max(MIN_SIZE, w); h = Math.max(MIN_SIZE, h);
      const x = handle.includes("w") ? box.x + box.w - w : box.x;
      const y = handle.includes("n") ? box.y + box.h - h : box.y;
      const sx = w / box.w, sy = h / box.h, fontScale = d.keepAspect ? Math.min(sx, sy) : 1;
      onScaleGroup(origins.filter((i) => !i.locked).map((i) => ({
        id: i.id, x: round(x + (i.x - box.x) * sx), y: round(y + (i.y - box.y) * sy), w: round(i.w * sx), h: round(i.h * sy),
        ...(i.type === "text" && fontScale !== 1 ? { fontSize: Math.round((i.fontSize ?? 12) * fontScale * 10) / 10 } : {}),
      })));
      return;
    }
    const { box, handle, rotation } = d;
    // Work in the item's own (unrotated) frame, keeping the corner/edge opposite the handle fixed on screen.
    const theta = (rotation * Math.PI) / 180, cos = Math.cos(theta), sin = Math.sin(theta);
    const lx = dx * cos + dy * sin, ly = -dx * sin + dy * cos;
    // Hold Alt (Option) to resize from the center; hold Shift on a corner to keep the proportions.
    const fromCenter = event.altKey, keepAspect = d.keepAspect || (event.shiftKey && handle.length === 2), grow = fromCenter ? 2 : 1;
    let w = box.w + grow * (handle.includes("e") ? lx : handle.includes("w") ? -lx : 0);
    let h = box.h + grow * (handle.includes("s") ? ly : handle.includes("n") ? -ly : 0);
    if (keepAspect) {
      const factor = Math.max(w / box.w, h / box.h);
      w = box.w * factor; h = box.h * factor;
    }
    w = Math.max(MIN_SIZE, w); h = Math.max(MIN_SIZE, h);
    const anchor = (width: number, height: number) => ({ x: handle.includes("e") ? -width / 2 : handle.includes("w") ? width / 2 : 0, y: handle.includes("s") ? -height / 2 : handle.includes("n") ? height / 2 : 0 });
    const turn = (p: { x: number; y: number }) => ({ x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos });
    const before = turn(anchor(box.w, box.h)), after = turn(anchor(w, h));
    const cx = fromCenter ? box.x + box.w / 2 : box.x + box.w / 2 + before.x - after.x, cy = fromCenter ? box.y + box.h / 2 : box.y + box.h / 2 + before.y - after.y;
    let x = cx - w / 2, y = cy - h / 2;
    if (snap && !keepAspect && !fromCenter && !rotation && !event.ctrlKey && !event.metaKey) {
      // Only the edges being dragged snap: to other objects, the page and guides, else to the grid when it is showing.
      const use = { x: handle.includes("e") ? [2] : handle.includes("w") ? [0] : [], y: handle.includes("s") ? [2] : handle.includes("n") ? [0] : [] };
      const r = smartSnap({ x, y, w, h }, d.targets, guideLines, reach, use);
      let left = x, top = y, right = x + w, bottom = y + h;
      if (handle.includes("e")) right += r.dx; if (handle.includes("w")) left += r.dx;
      if (handle.includes("s")) bottom += r.dy; if (handle.includes("n")) top += r.dy;
      if (gridOn) {
        if (r.dx === 0) { if (handle.includes("e")) right = gridSnap(right); if (handle.includes("w")) left = gridSnap(left); }
        if (r.dy === 0) { if (handle.includes("s")) bottom = gridSnap(bottom); if (handle.includes("n")) top = gridSnap(top); }
      }
      x = left; y = top; w = Math.max(MIN_SIZE, right - left); h = Math.max(MIN_SIZE, bottom - top);
      setSnapLines(r.lines);
    } else if (snapLines.length) setSnapLines([]);
    onResize(d.id, { x: round(x), y: round(y), w: round(w), h: round(h) });
  };

  const endDrag = () => {
    if (pendingSingle.current) { onSelect([pendingSingle.current]); pendingSingle.current = null; }
    if (pendingToggle.current) { const gone = pendingToggle.current; pendingToggle.current = null; onSelect(selectedIds.filter((id) => !gone.includes(id))); }
    if (snapLines.length) setSnapLines([]);
    if (drag.current) { drag.current = null; onDragEnd(); }
  };

  // Handles stay a constant on-screen size (and finger-sized hit area) at any zoom.
  const visual = 9 / zoom, hit = 26 / zoom;
  const sel = override?.active ? OVERRIDE : UI.accent; // the selection box turns teal while editing one record only
  // Group bounds use each item's drawn frame (see itemFrame), so the group outline wraps the member outlines exactly.
  const group = items.filter((item) => selectedIds.includes(item.id) && item.visible !== false && !item.locked)
    .map((item) => (item.type === "text" ? { ...item, h: itemFrame(item, record, meta, rawFields).h / PX_PER_IN } : item));
  const single = selectedIds.length === 1 ? items.find((item) => item.id === selectedIds[0]) : undefined;
  return (
    <svg
      ref={svgRef}
      className="template-svg"
      width={width * PX_PER_IN}
      height={height * PX_PER_IN}
      viewBox={`0 0 ${width * PX_PER_IN} ${height * PX_PER_IN}`}
      onPointerMove={onPointerMove}
      onPointerUp={() => { endDrag(); summonKeyboard(); }}
      onClick={summonKeyboard}
      onPointerCancel={endDrag}
    >
      {showGrid && (
        <>
          <defs><pattern id="gridPattern" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M 12 0 L 0 0 0 12" fill="none" stroke={UI.line} strokeWidth="0.7" /></pattern></defs>
          <rect width={width * PX_PER_IN} height={height * PX_PER_IN} fill="url(#gridPattern)" pointerEvents="none" />
        </>
      )}
      {finish === "shirt"
        ? <ShirtBackdrop w={width * PX_PER_IN} h={height * PX_PER_IN} fit={shirt} color={material ?? DESIGN.shirt} />
        : material && <rect x={-bleed * PX_PER_IN} y={-bleed * PX_PER_IN} width={(width + bleed * 2) * PX_PER_IN} height={(height + bleed * 2) * PX_PER_IN} rx={isRound ? undefined : (showBleed ? 0 : radius * PX_PER_IN)} fill={material} pointerEvents="none" />}
      {/* Print preview: artwork past the edge of the card is hidden, and only what is selected still shows its editing marks. You can keep selecting and editing. */}
      {preview && <defs><clipPath id="previewClip">{isRound ? <circle cx={(width / 2) * PX_PER_IN} cy={(height / 2) * PX_PER_IN} r={(width / 2 + bleed) * PX_PER_IN} /> : <rect x={-bleed * PX_PER_IN} y={-bleed * PX_PER_IN} width={(width + bleed * 2) * PX_PER_IN} height={(height + bleed * 2) * PX_PER_IN} rx={!showBleed ? radius * PX_PER_IN : 0} />}</clipPath></defs>}
      <g clipPath={preview ? "url(#previewClip)" : undefined}>
        {items.filter((item) => item.visible !== false && !(preview && item.reference)).map((item) => (
          <g key={item.id} onContextMenu={(e) => { if (onItemContextMenu && !(isolate && !isolate.has(item.id)) && (e.nativeEvent as unknown as { pointerType?: string }).pointerType !== "touch") { e.preventDefault(); e.stopPropagation(); onItemContextMenu(e, item); } }} opacity={isolate && !isolate.has(item.id) ? 0.3 : undefined} pointerEvents={isolate && !isolate.has(item.id) ? "none" : undefined}><ItemShape item={item} record={record} meta={meta} overrideMode={!!override?.active} outline={selectedIds.includes(item.id) ? (selectedIds.length === 1 ? "primary" : "member") : undefined} zoom={zoom} raw={rawFields} badge cropMode={cropId === item.id} quiet={preview} onPointerDown={(event) => startMove(event, item)} /></g>
        ))}
        {/* While stepping inside a repeater, the whole repeater is drawn faded over the page, so the other copies show as clones. */}
        {underlay && <g opacity={0.32} pointerEvents="none"><ItemShape item={underlay} record={record} meta={meta} quiet /></g>}
      </g>
      {finish && <FinishOverlay finish={finish} w={width * PX_PER_IN} h={height * PX_PER_IN} radius={radius} />}
      {glossy && <GlossSheen w={width * PX_PER_IN} h={height * PX_PER_IN} radius={radius * PX_PER_IN} round={isRound} />}
      {!preview && margins && (margins.top || margins.right || margins.bottom || margins.left) ? (
        isRound
          ? <circle cx={(width / 2) * PX_PER_IN} cy={(height / 2) * PX_PER_IN} r={Math.max(0, width / 2 - Math.max(margins.top, margins.right, margins.bottom, margins.left)) * PX_PER_IN} fill="none" stroke={UI.teal} strokeWidth="0.75" strokeDasharray="4 4" opacity="0.4" pointerEvents="none" />
          : <rect x={margins.left * PX_PER_IN} y={margins.top * PX_PER_IN} width={Math.max(0, width - margins.left - margins.right) * PX_PER_IN} height={Math.max(0, height - margins.top - margins.bottom) * PX_PER_IN} fill="none" stroke={UI.teal} strokeWidth="0.75" strokeDasharray="4 4" opacity="0.4" pointerEvents="none" />
      ) : null}
      {!preview && bleed > 0 && (() => {
        const P = PX_PER_IN, cx = (width / 2) * P, cy = (height / 2) * P, R = (width / 2 + bleed) * P, r = (width / 2) * P;
        const outer = isRound ? `M${cx - R} ${cy}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z` : `M${-bleed * P} ${-bleed * P}h${(width + bleed * 2) * P}v${(height + bleed * 2) * P}h${-(width + bleed * 2) * P}Z`;
        const inner = isRound ? `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z` : `M0 0h${width * P}v${height * P}h${-width * P}Z`;
        const dash = { stroke: UI.amber, strokeWidth: 2 / zoom, strokeDasharray: `${12 / zoom} ${5 / zoom} ${2 / zoom} ${5 / zoom}` };
        return (
          <g fill="none" pointerEvents="none">
            {/* The bleed band is faded, so what stays after the cut is easy to tell from the extra that wraps around the edge. */}
            <path d={`${outer}${inner}`} fillRule="evenodd" fill={DESIGN.white} fillOpacity="0.5" />
        // Drawn over the artwork so the edge is always visible: a long-dash-and-dot amber line with a pale halo, so it reads differently from the solid orange selection and ruler guides, the pink snap lines and the violet margin guide.
            {/* The finished edge: a solid line, so the real face is never mistaken for the fainter safe-margin guide. */}
            <path d={inner} stroke={DESIGN.ink} strokeWidth={1.5 / zoom} />
            <path d={outer} stroke={DESIGN.white} strokeOpacity="0.85" strokeWidth={3 / zoom} />
            <path d={outer} {...dash} />
          </g>
        );
      })()}
      {grow && !preview && (() => {
        // Where the template can grow: the edges that move with the content are striped and labeled, and a line shows the smallest it gets.
        const vertical = grow.axis === "height", total = (vertical ? height : width) * PX_PER_IN, across = (vertical ? width : height) * PX_PER_IN;
        const anchor = grow.anchor ?? "start";
        const min = Math.min(total, (grow.min ?? 0) * PX_PER_IN), u = 1 / zoom, band = 10 * u;
        // Edges that move: the far edge when the start is anchored, the near edge when the end is, both when centered.
        const edges: number[] = anchor === "start" ? [total] : anchor === "end" ? [0] : [0, total];
        const minLines: number[] = anchor === "start" ? [min] : anchor === "end" ? [total - min] : [(total - min) / 2, (total + min) / 2];
        const at = (n: number) => (vertical ? { x1: 0, y1: n, x2: across, y2: n } : { x1: n, y1: 0, x2: n, y2: across });
        const label = vertical ? "Height follows content" : "Width follows content";
        return (
          <g pointerEvents="none">
            <defs><pattern id="growStripes" width={8 * u} height={8 * u} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={4 * u} height={8 * u} fill={UI.accent} fillOpacity="0.35" /></pattern></defs>
            {edges.map((n) => {
              const outward = (n === 0 ? -1 : 1) * band;
              const x = vertical ? 0 : Math.min(n, n + outward), y = vertical ? Math.min(n, n + outward) : 0;
              return (
                <g key={n}>
                  <rect x={x} y={y} width={vertical ? across : band} height={vertical ? band : across} fill="url(#growStripes)" />
                  <text x={vertical ? across / 2 : x + band / 2} y={vertical ? (n === 0 ? y - 4 * u : y + band + 11 * u) : across / 2} fontSize={9 * u} fontWeight={700} fill={UI.accentInk} textAnchor="middle" transform={vertical ? undefined : `rotate(90 ${x + band / 2} ${across / 2})`} style={{ letterSpacing: 0.4 * u }}>{label.toUpperCase()}</text>
                </g>
              );
            })}
            {grow.min ? minLines.map((n) => <line key={n} {...at(n)} stroke={UI.accent} strokeWidth={1.25 * u} strokeDasharray={`${6 * u} ${4 * u}`} />) : null}
            {grow.min ? <text x={vertical ? 4 * u : minLines[0] + 4 * u} y={vertical ? minLines[0] - 4 * u : 10 * u} fontSize={9 * u} fill={UI.accentInk} fontWeight={600}>Smallest size</text> : null}
          </g>
        );
      })()}
      {override && !preview && selectedIds.length === 1 && (() => {
        const target = items.find((i) => i.id === selectedIds[0]);
        if (!target || target.visible === false || (!override.active && !isVariable(target))) return null;
        const { w, h } = itemFrame(target, record, meta, rawFields);
        // A two-way switch on the object's top-right corner (following its rotation) at a constant on-screen size:
        // the template on the left, this record's own copy (teal) on the right.
        const rad = ((target.rotation ?? 0) * Math.PI) / 180, cx = w / 2, cy = h / 2, ax = w - cx, ay = -cy;
        const px = target.x * PX_PER_IN + cx + ax * Math.cos(rad) - ay * Math.sin(rad), py = target.y * PX_PER_IN + cy + ax * Math.sin(rad) + ay * Math.cos(rad);
        const u = 1 / zoom, sw = 26 * u, sh = 22 * u;
        // Outside override mode the right side starts one. Inside it the two sides only change what you see: your override, or the original.
        const choose = (record: boolean) => (event: React.PointerEvent | React.MouseEvent) => { event.stopPropagation(); if (!override.active) { if (record) override.onToggle(); } else override.onPeek?.(!record); };
        const showsOverride = override.active && !override.peek, showsOriginal = !showsOverride;
        return (
          <g className="override-handle" data-no-pan transform={`translate(${px - 2 * sw + 6 * u} ${py - sh - 6 * u})`} role="group" aria-label="Original or override for this record" style={{ cursor: "pointer" }}>
            <rect x={-6 * u} y={-12 * u} width={2 * sw + 12 * u} height={sh + 24 * u} fill="transparent" onPointerDown={(e) => e.stopPropagation()} />
            <rect width={2 * sw} height={sh} rx={sh / 2} fill={DESIGN.white} stroke={override.active ? OVERRIDE : UI.accent} strokeWidth={1.5 * u} />
            <g role="button" aria-label={override.active ? "Preview the original (view only)" : "Original: the template and your data"} aria-pressed={showsOriginal} onPointerDown={(e) => e.stopPropagation()} onClick={choose(false)}>
              <rect width={sw} height={sh} fill="transparent" />
              {showsOriginal && <rect x={2 * u} y={2 * u} width={sw - 2 * u} height={sh - 4 * u} rx={(sh - 4 * u) / 2} fill={override.active ? OVERRIDE : UI.accent} />}
              <g transform={`translate(${(sw - 14 * u) / 2 + u} ${(sh - 14 * u) / 2}) scale(${14 * u / 24})`} fill="none" stroke={showsOriginal ? DESIGN.white : UI.ink4} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5v14a9 3 0 0 0 18 0V5" /><path d="M3 12a9 3 0 0 0 18 0" /></g>
            </g>
            <g role="button" aria-label={override.active ? "Your override for this record" : "Override: change this record only"} aria-pressed={showsOverride} onPointerDown={(e) => e.stopPropagation()} onClick={choose(true)}>
              <rect x={sw} width={sw} height={sh} fill="transparent" />
              {showsOverride && <rect x={sw} y={2 * u} width={sw - 2 * u} height={sh - 4 * u} rx={(sh - 4 * u) / 2} fill={OVERRIDE} />}
              <g transform={`translate(${sw + (sw - 14 * u) / 2 - u} ${(sh - 14 * u) / 2}) scale(${14 * u / 24})`} fill="none" stroke={showsOverride ? DESIGN.white : OVERRIDE} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></g>
            </g>
          </g>
        );
      })()}
      {dropTargetId && (() => {
        const target = items.find((i) => i.id === dropTargetId);
        if (!target) return null;
        const { w, h } = itemFrame(target, record, meta, rawFields);
        const b = 22 / zoom; // link badge on the top-right corner
        return (
          <g transform={`translate(${target.x * PX_PER_IN} ${target.y * PX_PER_IN})${target.rotation ? ` rotate(${target.rotation} ${w / 2} ${h / 2})` : ""}`} pointerEvents="none">
            <rect width={w} height={h} fill={UI.dataTint} stroke={UI.data} strokeWidth={2.5 / zoom} rx={3 / zoom} />
            <g transform={`translate(${w - b * 0.6} ${-b * 0.6}) scale(${b / 24})`}>
              <circle cx="12" cy="12" r="13" fill={UI.data} stroke={DESIGN.white} strokeWidth="2" />
              <g fill="none" stroke={DESIGN.white} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" transform="translate(3.5 3.5) scale(.71)"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></g>
            </g>
          </g>
        );
      })()}
      {/* Smart-snap guides while dragging: a thin line wherever an edge or center lines up with something else. */}
      {snapLines.map((l, i) => l.gap ? (
        // An equal-spacing marker: the measured gap with a tick at each end.
        <path key={i} d={l.axis === "x"
          ? `M${l.from * PX_PER_IN} ${l.at * PX_PER_IN}H${l.to * PX_PER_IN}M${l.from * PX_PER_IN} ${l.at * PX_PER_IN - 4 / zoom}v${8 / zoom}M${l.to * PX_PER_IN} ${l.at * PX_PER_IN - 4 / zoom}v${8 / zoom}`
          : `M${l.at * PX_PER_IN} ${l.from * PX_PER_IN}V${l.to * PX_PER_IN}M${l.at * PX_PER_IN - 4 / zoom} ${l.from * PX_PER_IN}h${8 / zoom}M${l.at * PX_PER_IN - 4 / zoom} ${l.to * PX_PER_IN}h${8 / zoom}`}
          fill="none" stroke={UI.guide} strokeWidth={1 / zoom} pointerEvents="none" />
      ) : l.axis === "x"
        ? <line key={i} x1={l.at * PX_PER_IN} x2={l.at * PX_PER_IN} y1={l.from * PX_PER_IN} y2={l.to * PX_PER_IN} stroke={UI.guide} strokeWidth={1 / zoom} pointerEvents="none" />
        : <line key={i} y1={l.at * PX_PER_IN} y2={l.at * PX_PER_IN} x1={l.from * PX_PER_IN} x2={l.to * PX_PER_IN} stroke={UI.guide} strokeWidth={1 / zoom} pointerEvents="none" />)}
      {group.length > 1 && (() => {
        const box = boundsOf(group), reach = 30 / zoom;
        const x = box.x * PX_PER_IN, y = box.y * PX_PER_IN, w = box.w * PX_PER_IN, h = box.h * PX_PER_IN;
        return (
          <g>
            <rect x={x} y={y} width={w} height={h} fill="none" stroke={sel} strokeWidth={1.5 / zoom} pointerEvents="none" />
            <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y - reach} stroke={sel} strokeWidth={1.2 / zoom} pointerEvents="none" />
            <g onPointerDown={(event) => startRotateGroup(event, group)} style={{ cursor: ROTATE_CURSOR, touchAction: "none" }}>
              <circle cx={x + w / 2} cy={y - reach} r={hit / 2} fill="transparent" />
              <circle cx={x + w / 2} cy={y - reach} r={visual * 0.62} fill={DESIGN.white} stroke={sel} strokeWidth={1.5 / zoom} pointerEvents="none" />
            </g>
            {HANDLES.map((handle) => {
              const hx = x + (handle.includes("w") ? 0 : handle.includes("e") ? w : w / 2), hy = y + (handle.includes("n") ? 0 : handle.includes("s") ? h : h / 2);
              return (
                <g key={handle} onPointerDown={(event) => startScaleGroup(event, handle, box, group)} style={{ cursor: cursorFor(handle, 0), touchAction: "none" }}>
                  <rect x={hx - hit / 2} y={hy - hit / 2} width={hit} height={hit} fill="transparent" />
                  <rect x={hx - visual / 2} y={hy - visual / 2} width={visual} height={visual} rx={visual * 0.2} fill={DESIGN.white} stroke={sel} strokeWidth={1.5 / zoom} pointerEvents="none" />
                </g>
              );
            })}
          </g>
        );
      })()}
      {single && single.type === "line" && !single.locked && single.visible !== false && (() => {
        const pts = linePoints(single);
        return (
          <g>
            {([["a", pts.a], ["b", pts.b]] as const).map(([which, pt]) => (
              <g key={which} onPointerDown={(event) => startLineEnd(event, single, which)} style={{ cursor: "move", touchAction: "none" }}>
                <circle cx={pt.x * PX_PER_IN} cy={pt.y * PX_PER_IN} r={hit / 2} fill="transparent" />
                <circle cx={pt.x * PX_PER_IN} cy={pt.y * PX_PER_IN} r={visual * 0.7} fill={DESIGN.white} stroke={sel} strokeWidth={1.5 / zoom} pointerEvents="none" />
              </g>
            ))}
          </g>
        );
      })()}
      {single && single.type !== "line" && !single.locked && single.visible !== false && (() => {
        const { w, h } = itemFrame(single, record, meta, rawFields), rotation = single.rotation ?? 0;
        const reach = 30 / zoom;
        return (
          <g transform={`translate(${single.x * PX_PER_IN} ${single.y * PX_PER_IN}) rotate(${rotation} ${w / 2} ${h / 2})`}>
            <line x1={w / 2} y1={0} x2={w / 2} y2={-reach} stroke={sel} strokeWidth={1.2 / zoom} pointerEvents="none" />
            <g onPointerDown={(event) => startRotate(event, single)} style={{ cursor: ROTATE_CURSOR, touchAction: "none" }}>
              <circle cx={w / 2} cy={-reach} r={hit / 2} fill="transparent" />
              <circle cx={w / 2} cy={-reach} r={visual * 0.62} fill={DESIGN.white} stroke={sel} strokeWidth={1.5 / zoom} pointerEvents="none" />
            </g>
            {HANDLES.map((handle) => {
              const x = (handle.includes("w") ? 0 : handle.includes("e") ? w : w / 2), y = (handle.includes("n") ? 0 : handle.includes("s") ? h : h / 2);
              return (
                <g key={handle} onPointerDown={(event) => startResize(event, single, handle)} style={{ cursor: cursorFor(handle, rotation), touchAction: "none" }}>
                  <rect x={x - hit / 2} y={y - hit / 2} width={hit} height={hit} fill="transparent" />
                  <rect x={x - visual / 2} y={y - visual / 2} width={visual} height={visual} rx={visual * 0.2} fill={DESIGN.white} stroke={sel} strokeWidth={1.5 / zoom} pointerEvents="none" />
                </g>
              );
            })}
          </g>
        );
      })()}
      {!preview && warnings && onWarning && items.filter((i) => warnings.has(i.id) && i.visible !== false).map((item) => {
        const { w, h } = itemFrame(item, record, meta, rawFields);
        const s = 20 / zoom; // a constant on-screen size, at the top-right corner of the box
        return (
          <g key={`warn-${item.id}`} transform={`translate(${item.x * PX_PER_IN} ${item.y * PX_PER_IN})${item.rotation ? ` rotate(${item.rotation} ${w / 2} ${h / 2})` : ""}`}>
            <g transform={`translate(${w - s * 0.2} ${-s * 0.8}) scale(${s / 24})`} style={{ cursor: "pointer", touchAction: "none" }}
              onPointerDown={(e) => { e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); onWarning(item.id, e.clientX, e.clientY); }}>
              <title>Some records don’t fit this text. Tap to see which.</title>
              <circle cx="12" cy="12" r="15" fill="transparent" />
              <path d="M12 2.6 22.4 20.6H1.6Z" fill={UI.amber} stroke={DESIGN.white} strokeWidth="2" strokeLinejoin="round" />
              <path d="M12 9.2v5.2" stroke={DESIGN.white} strokeWidth="2.4" strokeLinecap="round" /><circle cx="12" cy="17.4" r="1.4" fill={DESIGN.white} />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
