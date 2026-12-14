import { useRef, useState } from "react";
import { SquareDashedMousePointer, ChevronDown, FileSearch, FileText, LayoutGrid, Rows3, Grid2X2, Image as ImageIcon, Magnet, Circle, Maximize, Minus, MoveRight, PieChart, Barcode, Plus, QrCode, Route, Ruler, Type } from "lucide-react";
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
  /** Page layout: arrows from card to card in record order, and a quick way to add a card. */
  showOrder?: boolean; onShowOrder?: () => void; onAddCard?: () => void;
  onAddText: () => void; onAddShape: () => void; onAddCircle: () => void; onAddLine: () => void; onAddArrow: () => void; onAddCode: () => void; onAddRepeater: () => void; onAddBarcode: () => void; onAddImage: () => void; onAddReference: () => void;
  /** Tool palettes docked into this toolbar. */
  docked?: React.ReactNode;
  /** Page layout: show one sheet, every sheet in a scrolling column, or a grid of sheets. */
  pageView?: "single" | "scroll" | "grid"; onPageView?: (view: "single" | "scroll" | "grid") => void; pageCount?: number;
};

export function Toolbar(p: Props) {
  const [shapesAt, setShapesAt] = useState<{ x: number; y: number } | null>(null);
  const shapesRef = useRef<HTMLButtonElement>(null);
  const shapeBtnRef = useRef<HTMLButtonElement>(null);
  const [shapeAt, setShapeAt] = useState<{ x: number; y: number } | null>(null);
  const chooseShape = (action: () => void) => () => { setShapeAt(null); action(); };
  const snapRef = useRef<HTMLButtonElement>(null);
  const [snapAt, setSnapAt] = useState<{ x: number; y: number } | null>(null);
  // Only the two persistent states (on / off) are drawn; hover and press feedback never linger after a tap.
  const toggle = (on: boolean, label: string, onClick: () => void, icon: React.ReactNode, short?: string) => (
    <button className={short ? "tool-button toggle labeled" : "tool-button toggle"} title={label} aria-label={label} aria-pressed={on} onClick={onClick}>{icon}{short && <span className="tb-label">{short}</span>}</button>
  );
  const openShapes = () => { const r = shapesRef.current?.getBoundingClientRect(); if (r) setShapesAt({ x: r.left, y: r.bottom + 6 }); };
  const choose = (action: () => void) => () => { setShapesAt(null); action(); };

  return (
    <div className="canvas-toolbar">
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
          <div className="tool-group add-inline">
            <button className="tool-button labeled" title="Add text" aria-label="Add text" onClick={p.onAddText}><Type size={16} /><span className="tb-label">Text</span></button>
            <button ref={shapeBtnRef} className="tool-button with-caret labeled" title="Add a shape: rectangle, circle, line or arrow" aria-label="Add a shape" aria-haspopup="menu" aria-expanded={!!shapeAt} onClick={() => { const r = shapeBtnRef.current?.getBoundingClientRect(); setShapeAt(shapeAt || !r ? null : { x: r.left, y: r.bottom + 6 }); }}><ShapesIcon size={19} /><ChevronDown size={10} className="caret" /><span className="tb-label">Shapes</span></button>
            <button className="tool-button labeled" title="Add image or PDF" aria-label="Add image or PDF" onClick={p.onAddImage}><ImageIcon size={16} /><span className="tb-label">Image</span></button>
            <button className="tool-button labeled" title="Add a reference image: a faded, locked guide at the bottom that never prints" aria-label="Add reference image" onClick={p.onAddReference}><ReferenceImageIcon size={16} /><span className="tb-label">Reference</span></button>
          </div>
          <div className="tool-group add-collapsed">
            <button ref={shapesRef} className="tool-button with-caret labeled" title="Add something to the template" aria-label="Add" aria-haspopup="menu" aria-expanded={!!shapesAt} onClick={() => (shapesAt ? setShapesAt(null) : openShapes())}>
              <Plus size={16} /><ChevronDown size={10} className="caret" /><span className="tb-label">Add</span>
            </button>
          </div>
          <div className="toolbar-divider" />
        </>
      )}
      <div className="tool-group">
        {p.workspace === "template" && toggle(p.multi, "Select several: tap objects to add or remove them, or drag on empty canvas to draw a selection box", p.onMulti, <SquareDashedMousePointer size={16} />, "Select")}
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
      {shapeAt && (
        <>
          <div className="menu-scrim" onClick={() => setShapeAt(null)} />
          <div className="menu shapes-menu" role="menu" style={{ position: "fixed", left: Math.min(shapeAt.x, window.innerWidth - 220), top: shapeAt.y }}>
            <button role="menuitem" onClick={chooseShape(p.onAddShape)}><ShapesIcon size={15} /> <span>Rectangle<small>Turn it into a text box or photo placeholder in Properties</small></span></button>
            <button role="menuitem" onClick={chooseShape(p.onAddCircle)}><Circle size={15} /> <span>Circle<small>A round shape you can fill and outline</small></span></button>
            <button role="menuitem" onClick={chooseShape(p.onAddLine)}><Minus size={15} /> <span>Line<small>Drag its two ends anywhere</small></span></button>
            <button role="menuitem" onClick={chooseShape(p.onAddArrow)}><MoveRight size={15} /> <span>Arrow<small>A line with an arrowhead; change the ends in Properties</small></span></button>
            <button role="menuitem" onClick={chooseShape(p.onAddRepeater)}><PieChart size={15} /> <span>Repeater<small>Repeat shapes or your own objects around a circle or along a line</small></span></button>
            <button role="menuitem" onClick={chooseShape(p.onAddBarcode)}><Barcode size={15} /> <span>Barcode<small>Code 128 for scanners; text or numbers from your data</small></span></button>
            <button role="menuitem" onClick={chooseShape(p.onAddCode)}><QrCode size={15} /> <span>QR code<small>A web address, contact, Wi-Fi and more; can change for every record</small></span></button>
          </div>
        </>
      )}
      {shapesAt && (
        <>
          <div className="menu-scrim" onClick={() => setShapesAt(null)} />
          <div className="menu shapes-menu" role="menu" style={{ position: "fixed", left: Math.min(shapesAt.x, window.innerWidth - 220), top: shapesAt.y }}>
            <button role="menuitem" onClick={choose(p.onAddText)}><Type size={15} /> <span>Text<small>Typed or linked to a field</small></span></button>
            <button role="menuitem" onClick={choose(p.onAddShape)}><ShapesIcon size={15} /> <span>Rectangle<small>Turn it into a text box or photo placeholder in Properties</small></span></button>
            <button role="menuitem" onClick={choose(p.onAddCircle)}><Circle size={15} /> <span>Circle<small>A round shape; switch it back to a box in Properties</small></span></button>
            <button role="menuitem" onClick={choose(p.onAddLine)}><Minus size={15} /> <span>Line<small>Drag its two ends anywhere</small></span></button>
            <button role="menuitem" onClick={choose(p.onAddArrow)}><MoveRight size={15} /> <span>Arrow<small>A line with an arrowhead</small></span></button>
            <button role="menuitem" onClick={choose(p.onAddRepeater)}><PieChart size={15} /> <span>Repeater<small>Copies around a circle or along a line</small></span></button>
            <button role="menuitem" onClick={choose(p.onAddBarcode)}><Barcode size={15} /> <span>Barcode<small>Code 128; text or numbers from your data</small></span></button>
            <button role="menuitem" onClick={choose(p.onAddCode)}><QrCode size={15} /> <span>QR code<small>Scannable; can change for every record</small></span></button>
            <button role="menuitem" onClick={choose(p.onAddImage)}><ImageIcon size={15} /> <span>Image or PDF<small>From your library or a file</small></span></button>
            <button role="menuitem" onClick={choose(p.onAddReference)}><ReferenceImageIcon size={15} /> <span>Reference image<small>A faded, locked guide that never prints</small></span></button>
          </div>
        </>
      )}
    </div>
  );
}
