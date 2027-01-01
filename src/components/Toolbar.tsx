import { useLayoutEffect, useRef, useState } from "react";
import { Hand, SquareDashedMousePointer, ChevronDown, FileSearch, FileText, LayoutGrid, Rows3, Grid2X2, Image as ImageIcon, Magnet, Circle, Images, Maximize, Minus, PieChart, Star, Triangle, Barcode, Plus, QrCode, Route, Ruler, Spline, Square, Type } from "lucide-react";
import { MAX_ZOOM, MIN_ZOOM } from "./Viewport";
import { ZoomField } from "./ZoomField";
import { Spark } from "./Spark";
import { ReferenceImageIcon, ShapesIcon } from "./icons";
import type { SnapOptions } from "../lib/smartSnap";

type Props = {
  workspace: "template" | "layout";
  showGrid: boolean; onGrid: () => void;
  showRulers: boolean; onRulers: () => void;
  snap: boolean; onSnap: () => void;
  snapOptions: SnapOptions; onSnapOptions: (options: SnapOptions) => void;
  preview: boolean; onPreview: () => void;
  /** Zoom so the whole thing is in view, and center it. */
  onFit: () => void;
  zoom: number; minZoom?: number; onZoom: (zoom: number) => void; onZoomPreset: () => void;
  multi: boolean; onMulti: () => void;
  /** The hand tool: drag anywhere to move the canvas. */
  pan: boolean; onPan: () => void;
  /** Page layout: arrows from card to card in record order, and a quick way to add a card. */
  showOrder?: boolean; onShowOrder?: () => void; onAddCard?: () => void;
  onAddText: () => void; onAddCurvedText: () => void; onAddShape: () => void; onAddCircle: () => void; onAddLine: () => void; onAddStar: () => void; onAddTriangle: () => void; onAddCode: () => void; onAddRepeater: () => void; onAddBarcode: () => void; onAddImage: () => void; onAddReference: () => void;
  /** Tool palettes docked into this toolbar. */
  docked?: React.ReactNode;
  /** Page layout: show one sheet, every sheet in a scrolling column, or a grid of sheets. */
  pageView?: "single" | "scroll" | "grid"; onPageView?: (view: "single" | "scroll" | "grid") => void; pageCount?: number;
};

type Tool = { id: string; label: string; short: string; hint: string; icon: React.ReactNode; run: () => void };
type ToolGroup = { id: "text" | "shapes" | "media"; label: string; icon: React.ReactNode; tools: Tool[] };

/**
 * How much of the creation tools fit: 0 shows every tool as a button, with a divider between content types; 1 folds each type into one
 * button with a small down arrow; 2 folds everything into one Add menu. The toolbar is measured and steps down only when it overflows.
 */
function useToolTier(ref: React.RefObject<HTMLDivElement | null>, key: string) {
  const [state, setState] = useState({ tier: 0, width: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setState((s) => (Math.abs(s.width - el.clientWidth) < 1 ? s : { tier: 0, width: el.clientWidth })));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  useLayoutEffect(() => { setState((s) => ({ ...s, tier: 0 })); }, [key]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && el.scrollWidth > el.clientWidth + 1 && state.tier < 2) setState((s) => ({ ...s, tier: s.tier + 1 }));
  });
  return state.tier;
}

export function Toolbar(p: Props) {
  const bar = useRef<HTMLDivElement>(null);
  const tier = useToolTier(bar, `${p.workspace}|${p.pageView}|${p.docked ? 1 : 0}|${p.showOrder ? 1 : 0}`);
  /** The open creation menu: one content type, or all of them (the single Add menu). */
  const [menu, setMenu] = useState<{ group: ToolGroup["id"] | "all"; x: number; y: number } | null>(null);
  const openMenu = (group: ToolGroup["id"] | "all") => (event: React.MouseEvent<HTMLElement>) => {
    if (menu?.group === group) { setMenu(null); return; }
    const r = event.currentTarget.getBoundingClientRect();
    setMenu({ group, x: r.left, y: r.bottom + 6 });
  };
  const groups: ToolGroup[] = [
    { id: "text", label: "Text", icon: <Type size={16} />, tools: [
      { id: "text", label: "Text", short: "Text", hint: "Typed or linked to a field", icon: <Type size={16} />, run: p.onAddText },
      { id: "curved", label: "Curved text", short: "Curved", hint: "Text bent around a circle, for the rim of a button or badge", icon: <Spline size={16} />, run: p.onAddCurvedText },
    ] },
    { id: "shapes", label: "Shapes", icon: <ShapesIcon size={16} />, tools: [
      { id: "rect", label: "Rectangle", short: "Rectangle", hint: "Turn it into a text box or photo placeholder in Properties", icon: <Square size={16} />, run: p.onAddShape },
      { id: "circle", label: "Circle", short: "Circle", hint: "A round shape you can fill and outline", icon: <Circle size={16} />, run: p.onAddCircle },
      { id: "triangle", label: "Triangle", short: "Triangle", hint: "A three sided shape; change the corners in Properties", icon: <Triangle size={16} />, run: p.onAddTriangle },
      { id: "star", label: "Star or polygon", short: "Polystar", hint: "Any number of points; pull the inner size in for a star", icon: <Star size={16} />, run: p.onAddStar },
      { id: "line", label: "Line", short: "Line", hint: "Drag its two ends anywhere; add arrowheads in Properties", icon: <Minus size={16} />, run: p.onAddLine },
      { id: "repeater", label: "Repeater", short: "Repeater", hint: "Repeat shapes or your own objects around a circle or along a line", icon: <PieChart size={16} />, run: p.onAddRepeater },
    ] },
    { id: "media", label: "Media", icon: <Images size={16} />, tools: [
      { id: "image", label: "Image or PDF", short: "Image", hint: "From your library or a file", icon: <ImageIcon size={16} />, run: p.onAddImage },
      { id: "reference", label: "Reference image", short: "Reference", hint: "A faded, locked guide at the bottom that never prints", icon: <ReferenceImageIcon size={16} />, run: p.onAddReference },
      { id: "qr", label: "QR code", short: "QR code", hint: "A web address, contact, Wi-Fi and more; can change for every record", icon: <QrCode size={16} />, run: p.onAddCode },
      { id: "barcode", label: "Barcode", short: "Barcode", hint: "Code 128 for scanners; text or numbers from your data", icon: <Barcode size={16} />, run: p.onAddBarcode },
    ] },
  ];
  const toolButton = (t: Tool) => (
    <button key={t.id} className="tool-button labeled" title={`Add ${t.label.toLowerCase()}: ${t.hint}`} aria-label={`Add ${t.label.toLowerCase()}`} onClick={t.run}>{t.icon}<span className="tb-label">{t.short}</span></button>
  );
  const groupButton = (g: ToolGroup) => (
    <button key={g.id} className="tool-button with-caret labeled" title={`${g.label}: ${g.tools.map((t) => t.label.toLowerCase()).join(", ")}`} aria-label={`Add ${g.label.toLowerCase()}`} aria-haspopup="menu" aria-expanded={menu?.group === g.id} onClick={openMenu(g.id)}>
      {g.icon}<ChevronDown size={10} className="caret" /><span className="tb-label">{g.label}</span>
    </button>
  );
  const snapRef = useRef<HTMLButtonElement>(null);
  const [snapAt, setSnapAt] = useState<{ x: number; y: number } | null>(null);
  // Only the two persistent states (on / off) are drawn; hover and press feedback never linger after a tap.
  const toggle = (on: boolean, label: string, onClick: () => void, icon: React.ReactNode, short?: string) => (
    <button className={short ? "tool-button toggle labeled" : "tool-button toggle"} title={label} aria-label={label} aria-pressed={on} onClick={onClick}>{icon}{short && <span className="tb-label">{short}</span>}</button>
  );

  return (
    <div className="canvas-toolbar" ref={bar}>
      {p.workspace === "layout" && p.onAddCard && (
        <>
          <div className="tool-group">
            <button className="tool-button labeled" title="Add a card to the sheet: another copy of the template" aria-label="Add a card" onClick={p.onAddCard}><Plus size={16} /><span className="tb-label">Card</span></button>
          </div>
          <div className="toolbar-divider" />
        </>
      )}
      {p.workspace === "template" && (
        <>
          {tier === 0 && groups.map((g, i) => (
            <div key={g.id} className="tool-group add-group">{i > 0 && <div className="group-divider" aria-hidden="true" />}{g.tools.map(toolButton)}</div>
          ))}
          {tier === 1 && (
            <div className="tool-group add-group">
              <span className="split-tool">
                <button className="tool-button labeled split-main" title="Add text" aria-label="Add text" onClick={p.onAddText}><Type size={16} /><span className="tb-label">Text</span></button>
                <button className="tool-button split-caret" title="More text: curved text" aria-label="More text tools" aria-haspopup="menu" aria-expanded={menu?.group === "text"} onClick={openMenu("text")}><ChevronDown size={11} /></button>
              </span>
              <div className="group-divider" aria-hidden="true" />
              {groupButton(groups[1])}
              {groupButton(groups[2])}
            </div>
          )}
          {tier === 2 && (
            <div className="tool-group add-group">
              <button className="tool-button with-caret labeled" title="Add something to the template" aria-label="Add" aria-haspopup="menu" aria-expanded={menu?.group === "all"} onClick={openMenu("all")}>
                <Plus size={16} /><ChevronDown size={10} className="caret" /><span className="tb-label">Add</span>
              </button>
            </div>
          )}
          <div className="toolbar-divider" />
        </>
      )}
      <div className="tool-group">
        {p.workspace === "template" && toggle(p.multi, "Select several: tap objects to add or remove them, or drag on empty canvas to draw a selection box", p.onMulti, <SquareDashedMousePointer size={16} />, "Select")}
        {toggle(p.pan, "Move the canvas: drag anywhere to pan, even over objects (or hold the spacebar)", p.onPan, <Hand size={16} />, "Pan")}
        {toggle(p.showGrid, "Show grid", p.onGrid, <Grid2X2 size={15} />, "Grid")}
        {toggle(p.showRulers, "Show rulers", p.onRulers, <Ruler size={15} />, "Rulers")}
        <span className="split-tool">
          {toggle(p.snap, "Smart snapping: line up with other objects, the page and guides (hold Ctrl/⌘ to move freely)", p.onSnap, <Magnet size={15} />, "Snap")}
          <button ref={snapRef} className="tool-button split-caret" title="Choose what snaps" aria-label="Snapping options" aria-haspopup="menu" aria-expanded={!!snapAt} onClick={() => { const r = snapRef.current?.getBoundingClientRect(); setSnapAt(snapAt || !r ? null : { x: r.left, y: r.bottom + 6 }); }}><ChevronDown size={11} /></button>
        </span>
        {p.workspace === "layout" && p.onShowOrder && toggle(!!p.showOrder, "Show the order: thin arrows from card to card in the order their records come (dotted between copies of the same record)", p.onShowOrder, <><Route size={16} /><Spark id="order" title="See the record order" text="Draws thin arrows from card to card in the order their records come. Dotted arrows join cards that show the same record." /></>, "Order")}
        {toggle(p.preview, "Print preview", p.onPreview, <FileSearch size={16} />, "Preview")}
      </div>
      {p.workspace === "layout" && p.onPageView && (
        <div className="seg-mini view-modes" role="group" aria-label="How sheets are shown">
          <button className={p.pageView === "single" ? "active" : ""} aria-pressed={p.pageView === "single"} title="One sheet at a time" aria-label="One sheet at a time" onClick={() => p.onPageView!("single")}><FileText size={14} /><span className="tb-label">Single</span></button>
          <button className={p.pageView === "scroll" ? "active" : ""} aria-pressed={p.pageView === "scroll"} title="All sheets, scrolling down the page" aria-label="All sheets in a column" onClick={() => p.onPageView!("scroll")}><Rows3 size={14} /><span className="tb-label">Column</span></button>
          <button className={p.pageView === "grid" ? "active" : ""} aria-pressed={p.pageView === "grid"} title="All sheets in a grid" aria-label="All sheets in a grid" onClick={() => p.onPageView!("grid")}><LayoutGrid size={14} /><span className="tb-label">Grid</span></button>
        </div>
      )}
      {p.docked}
      <div className="toolbar-spacer" />
      <div className="zoom-control">
        <button className="tool-button labeled fit-btn" title="Zoom to fit: show the whole thing, centered" aria-label="Zoom to fit" onClick={p.onFit}><Maximize size={16} /><span className="tb-label">Fit</span></button>
        <input aria-label="Zoom level" className="zoom-slider" type="range" min={Math.log(p.minZoom ?? MIN_ZOOM)} max={Math.log(MAX_ZOOM)} step="0.01" value={Math.log(p.zoom)} onChange={(e) => p.onZoom(Math.exp(Number(e.target.value)))} />
        <ZoomField zoom={p.zoom} onZoom={p.onZoom} onPreset={p.onZoomPreset} />
      </div>

      {snapAt && (
        <>
          <div className="menu-scrim" onClick={() => setSnapAt(null)} />
          <div className="menu snap-menu" role="menu" style={{ position: "fixed", left: Math.min(snapAt.x, window.innerWidth - 250), top: snapAt.y }}>
            <label className="snap-master"><input type="checkbox" checked={p.snap} onChange={p.onSnap} /> <span>Snapping<small>Master switch (the magnet)</small></span></label>
            {([
              ["objects", "Other objects", "Edges and centers line up"],
              ["spacing", "Equal spacing", "Matching gaps between objects"],
              ["page", "Page", "Edges and center of the template"],
              ["margins", "Margins", "The template's dashed safe area"],
              ["guides", "Guides", "Lines dragged from the rulers"],
              ["grid", "Grid", "Only while the grid is showing"],
            ] as const).map(([key, label, hint]) => (
              <label key={key} role="menuitemcheckbox" aria-checked={p.snapOptions[key]} className={p.snap ? undefined : "dim"}>
                <input type="checkbox" checked={p.snapOptions[key]} onChange={(e) => p.onSnapOptions({ ...p.snapOptions, [key]: e.target.checked })} /> <span>{label}<small>{hint}</small></span>
              </label>
            ))}
          </div>
        </>
      )}
      {menu && (
        <>
          <div className="menu-scrim" onClick={() => setMenu(null)} />
          <div className="menu shapes-menu" role="menu" style={{ position: "fixed", left: Math.max(6, Math.min(menu.x, window.innerWidth - 260)), top: menu.y, maxHeight: `calc(100vh - ${menu.y + 12}px)`, overflowY: "auto" }}>
            {groups.filter((g) => menu.group === "all" || g.id === menu.group).map((g, i) => (
              <div key={g.id} role="group" aria-label={g.label}>
                {menu.group === "all" && <>{i > 0 && <div className="menu-rule" />}<div className="menu-heading">{g.label}</div></>}
                {g.tools.map((t) => <button key={t.id} role="menuitem" onClick={() => { setMenu(null); t.run(); }}>{t.icon} <span>{t.label}<small>{t.hint}</small></span></button>)}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
