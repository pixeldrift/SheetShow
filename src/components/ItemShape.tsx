import { useEffect, useId, useState } from "react";
import type { DesignItem, RecordMeta, RecordRow } from "../types";
import { useImages } from "./ImageContext";
import { useCardShape } from "./CardShape";
import { FinishOverlay } from "./FinishOverlay";
import type { Finish } from "../lib/finish";
import { curvePath } from "../lib/curve";
import { cornerRadii, isUniform, paddingsOf, roundedRectPath, type Radii } from "../lib/shape";
import { fieldDisplayName } from "../lib/data";
import { PX_PER_IN, valueFor, valueWithMap } from "../lib/data";
import { fontStack } from "../lib/fonts";
import { layoutText, richFont, spacingPx, type TextLayout } from "../lib/text";
import { RepeaterShape } from "./RepeaterShape";
import { CodeShape } from "./CodeShape";
import { codeText } from "../lib/codeText";
import { ImageFxFilter, hasImageFx } from "./ImageFxFilter";
import { pictureRect, rememberSize, useNaturalSize, visibleCrop, type Crop } from "../lib/crop";
import { DESIGN } from "../lib/designColors";
import { UI } from "../lib/uiColors";
import { polystarPath } from "../lib/polystar";

type Props = {
  item: DesignItem;
  record: RecordRow;
  meta: RecordMeta;
  /** Editor only: how to draw the selection outline. "primary" = the single selected item, "member" = one of several. */
  outline?: "primary" | "member";
  /** Editing one record only: selection outlines turn teal. */
  overrideMode?: boolean;
  /** Editor zoom, so outlines keep a constant on-screen thickness. */
  zoom?: number;
  /** Page layout's edit mode: the item can be clicked (via its slot) even though it has no pointer handler. */
  interactive?: boolean;
  /** Editor only: show linked text as {field} instead of the record's value, to see at a glance what is variable. */
  raw?: boolean;
  /** Editor only: mark selected text that is linked to the data with a small database icon. */
  badge?: boolean;
  /** Editor only: this picture is being cropped, so the whole picture shows faded behind its frame. */
  cropMode?: boolean;
  /** Print preview: no hover outlines or marks on things that are not selected. */
  quiet?: boolean;
  /** This item has hand edits on this record's copy. */
  overridden?: boolean;
  /** Set for the editable canvas; omitted for thumbnails and print output. */
  onPointerDown?: (event: React.PointerEvent<SVGGElement>) => void;
};

/**
 * Lays an item out. `frame` is the box shown to the user (outline, handles, rotation center): the item's own box,
 * grown to cover wrapped text that runs past it, unless auto-fit is keeping the text inside.
 */
/** What a linked text shows in "field names" view: {name}. Static text (including your own {merge} fields) stays as typed. */
const rawText = (item: DesignItem) => (item.field ? `{{${item.field.startsWith("__") ? fieldDisplayName(item.field) : item.field}}}` : item.text ?? "");

/** Text that gets its words from the data: a linked field, or your own wording with {{fields}} in it. */
export const isLinked = (item: DesignItem) => item.type === "text" && (!!item.field || /\{\{/.test(item.text ?? ""));

function layoutItem(source: DesignItem, record: RecordRow, meta: RecordMeta, raw = false) {
  const w = source.w * PX_PER_IN;
  const boxH = source.h * PX_PER_IN;
  if (source.type !== "text") return { item: source, w, boxH, h: boxH, fontSize: 0, lines: [] as string[], issue: null as TextLayout["issue"], rich: undefined as TextLayout["rich"] };
  // The {{field names}} view is longer than most values (a two-digit page number is {{Page number}}): show it on one line,
  // clipped to the box, so a narrow box stays narrow and tidy.
  const effective: DesignItem = raw && isLinked(source) ? { ...source, wrap: false, autoFit: "off", overflow: "clip" } : source;
  let layout: TextLayout;
  if (!raw && source.runs?.length) { const v = valueWithMap(source, record, meta); layout = layoutText(effective, v.text, w, boxH, v.src); }
  else layout = layoutText(effective, raw ? rawText(source) : valueFor(source, record, meta), w, boxH);
  // Without auto-fit or truncation, wrapped text can run past the box, so the frame grows to cover it.
  const expands = (effective.autoFit ?? "off") === "off" && (effective.overflow ?? "spill") === "spill";
  const h = expands ? Math.max(boxH, layout.needH) : boxH;
  return { item: layout.item, w, boxH, h, fontSize: layout.fontPx, lines: layout.lines, issue: layout.issue, rich: layout.rich };
}

/** The frame (px) the editor should draw handles and outlines on. */
export const itemFrame = (item: DesignItem, record: RecordRow, meta: RecordMeta, raw = false) => {
  const { w, h } = layoutItem(item, record, meta, raw);
  return { w, h };
};

/** The type size (px at 100%) the canvas actually draws a text object at, after any shrink-to-fit. */
export const textFontPx = (item: DesignItem, record: RecordRow, meta: RecordMeta) => layoutItem(item, record, meta).fontSize;

const ACCENT = UI.accent;
export const OVERRIDE = UI.teal; // teal marks anything that has been hand-edited on one record
const PT = 96 / 72; // CSS px per point

/** Tries each URL in turn (a web source can fail, leaving a library fallback). */
function ImageLayer({ urls, w, h, fit, editor, label, crop, itemId }: { urls: string[]; w: number; h: number; fit: "cover" | "contain" | "stretch"; editor: boolean; label: string; crop?: Crop; itemId?: string }) {
  const [index, setIndex] = useState(0);
  const key = urls.join("\n");
  useEffect(() => setIndex(0), [key]);
  const url = urls[index];
  const size = useNaturalSize(url);
  useEffect(() => { if (size && itemId) rememberSize(itemId, size); }, [size, itemId]);
  if (url && crop && size) {
    const r = pictureRect(size, crop, w, h, fit);
    return <image href={url} x={r.x} y={r.y} width={r.w} height={r.h} preserveAspectRatio="none" onError={() => setIndex((n) => n + 1)} />;
  }
  if (url) return <image href={url} width={w} height={h} preserveAspectRatio={fit === "contain" ? "xMidYMid meet" : fit === "stretch" ? "none" : "xMidYMid slice"} onError={() => setIndex((n) => n + 1)} />;
  if (!editor) return null; // missing pictures print blank; the editor shows a tile so you can see and fix them
  return (
    <g>
      <rect width={w} height={h} fill={UI.line2} />
      <path d={`M0 0L${w} ${h}M${w} 0L0 ${h}`} stroke={UI.line} strokeWidth="1" />
      <text x={w / 2} y={h / 2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.min(11, h / 3)} fontFamily="DM Sans, sans-serif" fill={UI.ink4}>{label}</text>
    </g>
  );
}

/** One design object as SVG, positioned in inches. Shared by the editor, page layout and print output. */
export function ItemShape({ item: source, record, meta, outline, overrideMode, zoom = 1, interactive, overridden, raw, badge, cropMode, quiet, onPointerDown }: Props) {
  const images = useImages();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const laid = layoutItem(source, record, meta, raw);
  const { item, w, boxH, h, fontSize, lines } = laid;
  const rich = item.curve ? undefined : laid.rich; // curved text is drawn as one line along the circle, from the same styled pieces
  const lineStep = fontSize * (item.lineHeight ?? 1.2);
  const anchor = item.align === "center" ? "middle" : item.align === "right" ? "end" : "start";
  const [padT, padR, , padL] = item.type === "text" ? paddingsOf(item).map((v) => v * PX_PER_IN) : [0, 0, 0, 0];
  const textX = item.align === "center" ? padL + (w - padL - padR) / 2 : item.align === "right" ? w - padR : padL;
  const rotate = (item.rotation ? ` rotate(${item.rotation} ${w / 2} ${h / 2})` : "") + (item.flipX || item.flipY ? ` translate(${item.flipX ? w : 0} ${item.flipY ? h : 0}) scale(${item.flipX ? -1 : 1} ${item.flipY ? -1 : 1})` : "");
  const editor = !!onPointerDown || !!interactive;

  // Frame: drawn inside the box so it never pushes past the item's edges. Rectangles keep their legacy 1px outline.
  const hasStroke = !!item.stroke && item.stroke !== "none";
  const strokePx = hasStroke ? (item.strokeWidth !== undefined ? item.strokeWidth * PT : item.type === "rect" ? 1 : PT) : 0;
  const dash: Record<string, unknown> = item.strokeStyle === "dashed" ? { strokeDasharray: `${Math.max(strokePx * 3, 4)} ${Math.max(strokePx * 2, 3)}` }
    : item.strokeStyle === "dotted" ? { strokeDasharray: `0 ${Math.max(strokePx * 2, 3)}`, strokeLinecap: "round" } : {};
  // Text boxes can have a background and frame too; they follow the text's own frame height.
  const shapeH = item.type === "text" ? h : boxH;
  const radii = cornerRadii(item, w, shapeH);
  const uniform = isUniform(radii);
  /** The item's outline inset by `inset` px, with corners rounded to match. */
  const outlineShape = (inset: number, extra: Record<string, unknown>) => {
    if (item.poly) return <path d={polystarPath(item.poly, inset, inset, Math.max(0, w - 2 * inset), Math.max(0, shapeH - 2 * inset))} strokeLinejoin="round" {...extra} />;
    const inner = radii.map((r) => Math.max(0, r - inset)) as Radii;
    return uniform
      ? <rect x={inset} y={inset} width={Math.max(0, w - 2 * inset)} height={Math.max(0, shapeH - 2 * inset)} rx={inner[0]} {...extra} />
      : <path d={roundedRectPath(inset, inset, Math.max(0, w - 2 * inset), Math.max(0, shapeH - 2 * inset), inner)} {...extra} />;
  };

  let urls: string[] = [];
  let missingLabel = "Picture";
  if (item.type === "image") {
    if (item.imageSource && raw) {
      missingLabel = item.imageSource.mode === "column" ? `{{${item.imageSource.column}}}` : item.imageSource.pattern;
    } else if (item.imageSource) {
      const match = images.resolver.resolve(item, record);
      urls = [match, ...match.alternates].filter((m) => m.kind !== "none").map((m) => m.url ?? images.urlFor(m.asset?.id)).filter((u): u is string => !!u);
      if (!urls.length) { const fallback = images.urlFor(item.fallbackAssetId); if (fallback) urls = [fallback]; }
      missingLabel = match.candidate ? `No match: ${match.candidate.slice(0, 28)}` : "Data-driven picture";
    } else if (item.assetId) urls = [images.urlFor(item.assetId)].filter((u): u is string => !!u);
    else if (item.src) urls = [item.src];
  }

  const cropSize = useNaturalSize(item.type === "image" && cropMode ? urls[0] : undefined);
  const shadow = item.shadow;
  return (
    <g
      data-item-id={item.id}
      transform={`translate(${item.x * PX_PER_IN} ${item.y * PX_PER_IN})${rotate}`}
      className={editor ? (item.locked ? "canvas-object locked" : "canvas-object") : undefined}
      onPointerDown={onPointerDown}
    >
      {(shadow || item.type === "image" || (item.type === "text" && item.overflow === "clip")) && (
        <defs>
          {shadow && <filter id={`${uid}s`} x="-60%" y="-60%" width="220%" height="220%" colorInterpolationFilters="sRGB"><feDropShadow dx={shadow.x * PT} dy={shadow.y * PT} stdDeviation={Math.max(0, shadow.blur * PT) / 2} floodColor={shadow.color} floodOpacity={shadow.opacity} /></filter>}
          {item.type === "image" && <clipPath id={`${uid}c`}>{outlineShape(0, {})}</clipPath>}
          {item.type === "image" && hasImageFx(item.imageFx) && <ImageFxFilter id={`${uid}fx`} fx={item.imageFx!} />}
          {item.type === "text" && item.overflow === "clip" && <clipPath id={`${uid}t`}><rect width={w} height={boxH} /></clipPath>}
        </defs>
      )}
      <g opacity={(item.opacity ?? 1) * (source._ruleHidden ? 0.22 : 1)} filter={shadow ? `url(#${uid}s)` : undefined}>
        {item.type === "line" && (() => {
          const sw = Math.max(0.5, (item.strokeWidth ?? 1.5) * PT);
          const x1 = item.lineFlipX ? w : 0, y1 = item.lineFlipY ? boxH : 0, x2 = item.lineFlipX ? 0 : w, y2 = item.lineFlipY ? 0 : boxH;
          const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len;
          const color = item.stroke && item.stroke !== "none" ? item.stroke : DESIGN.ink;
          const head = Math.max(sw * 4, 9);
          const cap = (kind: "none" | "arrow" | "dot" | undefined, x: number, y: number, dx: number, dy: number) => {
            if (kind === "arrow") {
              const bx = x - dx * head, by = y - dy * head, nx = -dy * head * 0.45, ny = dx * head * 0.45;
              return <polygon points={`${x},${y} ${bx + nx},${by + ny} ${bx - nx},${by - ny}`} fill={color} stroke={color} strokeWidth={sw * 0.4} strokeLinejoin="round" />;
            }
            if (kind === "dot") return <circle cx={x} cy={y} r={Math.max(sw * 1.4, 3)} fill={color} />;
            return null;
          };
          // The line stops short of an arrowhead so its tip stays sharp.
          const pull = (kind: string | undefined) => (kind === "arrow" ? head * 0.7 : 0);
          return (
            <>
              <line x1={x1 + ux * pull(item.capStart)} y1={y1 + uy * pull(item.capStart)} x2={x2 - ux * pull(item.capEnd)} y2={y2 - uy * pull(item.capEnd)} stroke={color} strokeWidth={sw} fill="none"
                strokeLinecap={item.strokeStyle === "dotted" ? "round" : "butt"} strokeDasharray={item.strokeStyle === "dashed" ? `${Math.max(sw * 3, 4)} ${Math.max(sw * 2, 3)}` : item.strokeStyle === "dotted" ? `0 ${Math.max(sw * 2, 3)}` : undefined} />
              {cap(item.capStart, x1, y1, -ux, -uy)}
              {cap(item.capEnd, x2, y2, ux, uy)}
              {editor && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={Math.max(16, sw)} />}
            </>
          );
        })()}
        {item.type === "rect" && outlineShape(strokePx / 2, { fill: item.fill ?? DESIGN.fill, stroke: hasStroke ? item.stroke : "none", strokeWidth: strokePx, ...dash })}
        {/* A box with no fill paints nothing a pointer can hit, so while editing it gets an invisible fill, and a wide invisible edge to grab. */}
        {item.type === "rect" && editor && (item.fill === "none" || item.fill === "transparent") && outlineShape(strokePx / 2, { fill: "transparent", stroke: "transparent", strokeWidth: Math.max(strokePx, 12 / (zoom || 1)), pointerEvents: "all" })}
        {item.type === "repeater" && editor && <rect width={w} height={boxH} fill="transparent" />}
        {item.type === "repeater" && item.repeater && <RepeaterShape item={item} w={w} h={boxH} strokePx={strokePx} dash={dash} record={record} meta={meta} />}
        {item.type === "code" && item.code && <CodeShape spec={item.code} text={codeText(item.code, record, meta)} w={w} h={boxH} logoUrl={images.urlFor(item.assetId)} />}
        {item.type === "image" && (
          <>
            {cropMode && cropSize && urls[0] && (() => {
              // Cropping: the whole picture shows faded, so you can see how much is available outside the frame.
              const r = pictureRect(cropSize, visibleCrop(item.crop, cropSize, w, boxH, item.imageFit ?? "cover"), w, boxH, item.imageFit ?? "cover");
              return <image href={urls[0]} x={r.x} y={r.y} width={r.w} height={r.h} preserveAspectRatio="none" opacity={0.3} pointerEvents="none" />;
            })()}
            <g clipPath={`url(#${uid}c)`}><g filter={hasImageFx(item.imageFx) ? `url(#${uid}fx)` : undefined}><ImageLayer urls={urls} w={w} h={boxH} fit={item.imageFit ?? "cover"} editor={editor} label={missingLabel} crop={item.crop} itemId={item.id} /></g></g>
            {strokePx > 0 && outlineShape(strokePx / 2, { fill: "none", stroke: item.stroke, strokeWidth: strokePx, pointerEvents: "none", ...dash })}
          </>
        )}
        {item.type === "text" && (
          <>
            {(item.fill || hasStroke) && outlineShape(strokePx / 2, { fill: item.fill ?? "none", stroke: hasStroke ? item.stroke : "none", strokeWidth: strokePx, ...dash })}
            {/* Invisible hit area so thin text is easy to grab with a finger. */}
            {editor && <rect width={w} height={h} fill="transparent" />}
            {rich ? (() => {
              let top = padT;
              const stroke = item.textStroke ? { stroke: item.textStroke.color, strokeWidth: item.textStroke.width * 2 * PT, paintOrder: "stroke", strokeLinejoin: "round" as const } : {};
              return (
                <g clipPath={item.overflow === "clip" ? `url(#${uid}t)` : undefined}>
                  {rich.map((line, i) => {
                    const y = top + line.fontPx * 1.15; top += line.height;
                    const [, , , lp] = paddingsOf(item).map((v) => v * PX_PER_IN), inner = w - lp - padR;
                    const x0 = line.align === "center" ? lp + (inner - line.width) / 2 : line.align === "right" ? w - padR - line.width : lp;
                    return (
                      <text key={i} x={x0} y={y} style={item.kerning === false ? { fontKerning: "none" } : undefined} {...stroke}>
                        {line.pieces.map((p, k) => (
                          <tspan key={k} fontFamily={fontStack(p.style.fontFamily)} fontStyle={p.style.italic ? "italic" : "normal"} fontWeight={p.style.weight} fontSize={p.style.fontPx} fill={p.style.color}
                            letterSpacing={p.style.spacing || undefined} textDecoration={p.style.underline ? "underline" : undefined} xmlSpace="preserve" data-font={richFont(p.style)}>{p.text}</tspan>
                        ))}
                      </text>
                    );
                  })}
                </g>
              );
            })() : null}
            {item.curve && (() => {
              // Styled parts (colors, sizes…) come from the rich layout; its lines are joined into the one line the circle carries.
              const pieces = laid.rich?.flatMap((line, i) => (i ? [{ ...line.pieces[0], text: " " }] : []).concat(line.pieces));
              const biggest = pieces?.length ? Math.max(...pieces.map((p) => p.style.fontPx)) : fontSize;
              const path = curvePath(item.curve, w / 2, boxH / 2, Math.min(w, boxH) / 2, biggest, item.align);
              return (
                <g>
                  <defs><path id={`${uid}p`} d={path.d} /></defs>
                  <text fontFamily={fontStack(item.fontFamily)} fontStyle={item.italic ? "italic" : "normal"} letterSpacing={item.letterSpacing ? spacingPx(item) : undefined} fontWeight={item.weight ?? 500} fontSize={fontSize} fill={item.color ?? DESIGN.ink} textAnchor={path.anchor} xmlSpace="preserve"
                    {...(item.textStroke ? { stroke: item.textStroke.color, strokeWidth: item.textStroke.width * 2 * PT, paintOrder: "stroke", strokeLinejoin: "round" as const } : {})}>
                    <textPath href={`#${uid}p`} startOffset={path.offset}>
                      {pieces
                        ? pieces.map((p, k) => <tspan key={k} fontFamily={fontStack(p.style.fontFamily)} fontStyle={p.style.italic ? "italic" : "normal"} fontWeight={p.style.weight} fontSize={p.style.fontPx} fill={p.style.color} letterSpacing={p.style.spacing || undefined} textDecoration={p.style.underline ? "underline" : undefined} xmlSpace="preserve">{p.text}</tspan>)
                        : lines.join(" ")}
                    </textPath>
                  </text>
                </g>
              );
            })()}
            {!rich && !item.curve && <g clipPath={item.overflow === "clip" ? `url(#${uid}t)` : undefined}><text x={textX} y={padT + fontSize * 1.15} fontFamily={fontStack(item.fontFamily)} fontStyle={item.italic ? "italic" : "normal"} letterSpacing={item.letterSpacing ? spacingPx(item) : undefined} style={item.kerning === false ? { fontKerning: "none" } : undefined} textDecoration={item.underline ? "underline" : undefined} fontSize={fontSize} fontWeight={item.weight ?? 500} fill={item.color ?? DESIGN.ink} textAnchor={anchor}
              {...(item.textStroke ? { stroke: item.textStroke.color, strokeWidth: item.textStroke.width * 2 * PT, paintOrder: "stroke", strokeLinejoin: "round" as const } : {})}>
              {lines.map((line, i) => <tspan key={i} x={textX} dy={i === 0 ? 0 : lineStep}>{line || "\u00a0"}</tspan>)}
            </text></g>}
          </>
        )}
      </g>
      {/* Not selected: a small blue dot says "this takes its value from the data". Editor only; it never prints. */}
      {badge && !outline && !quiet && isLinked(source) && <circle cx={0} cy={0} r={5 / zoom} fill={UI.data} stroke={UI.surface} strokeWidth={2 / zoom} pointerEvents="none"><title>Linked to your data</title></circle>}
      {badge && outline && isLinked(source) && (() => {
        const s = 14 / zoom;
        return (
          <g transform={`translate(${-s * 0.5} ${-s * 0.5}) scale(${s / 24})`} pointerEvents="none">
            <title>Linked to your data</title>
            <rect width="24" height="24" rx="6" fill={UI.dataSoft} stroke={UI.dataLine} strokeWidth="1.6" />
            <g transform="translate(4.5 4.5) scale(.625)" fill="none" stroke={UI.data} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5v14a9 3 0 0 0 18 0V5" /><path d="M3 12a9 3 0 0 0 18 0" /></g>
          </g>
        );
      })()}
      {/* Outline sits exactly on the frame edge, so the resize handles (centered on the same edge) attach to it. */}
      {editor && !outline && !quiet && <rect className="hover-outline" width={w} height={h} fill="none" stroke={ACCENT} strokeWidth={1 / zoom} pointerEvents="none" />}
      {source._ruleHidden && editor && !quiet && <rect width={w} height={h} fill="none" stroke={UI.ink4} strokeWidth={1 / zoom} strokeDasharray={`${3 / zoom} ${3 / zoom}`} pointerEvents="none" />}
      {overridden && !outline && !quiet && <rect width={w} height={h} fill="none" stroke={OVERRIDE} strokeWidth={1.5 / zoom} strokeDasharray={`${4 / zoom} ${3 / zoom}`} pointerEvents="none" />}
      {outline && <rect width={w} height={h} fill="none" stroke={overrideMode || (outline === "primary" && overridden) ? OVERRIDE : ACCENT} strokeWidth={(outline === "primary" ? 1.5 : 1) / zoom} strokeOpacity={outline === "primary" ? 1 : 0.7} pointerEvents="none" />}
    </g>
  );
}

/** A full template rendered at natural size, clipped to its bounds. In page edit mode its items can be picked. */
export function TemplateThumbnail({ items, record, meta, width, height, bleed = 0, finish, radius = 0, interactive, quiet, selectedItemId, overriddenIds, zoom }: {
  items: DesignItem[]; record: RecordRow; meta: RecordMeta; width: number; height: number; /** Artwork may run this far (inches) past the trim edge. */ bleed?: number;
  /** The physical look drawn over the face (never printed). */ finish?: Finish; /** Round the face's corners (inches); only for previews, never for printing. */ radius?: number;
  interactive?: boolean; quiet?: boolean; selectedItemId?: string | null; overriddenIds?: Set<string>; zoom?: number;
}) {
  const round = useCardShape(), clipId = useId();
  const rx = radius * PX_PER_IN;
  const r = (width / 2 + bleed) * PX_PER_IN;
  return (
    <svg className="template-thumb" width={(width + bleed * 2) * PX_PER_IN} height={(height + bleed * 2) * PX_PER_IN} viewBox={`${-bleed * PX_PER_IN} ${-bleed * PX_PER_IN} ${(width + bleed * 2) * PX_PER_IN} ${(height + bleed * 2) * PX_PER_IN}`}
      style={bleed ? { position: "absolute", left: -bleed * PX_PER_IN, top: -bleed * PX_PER_IN } : undefined}>
      {(round || rx > 0) && <defs><clipPath id={clipId}>{round ? <circle cx={(width / 2) * PX_PER_IN} cy={(height / 2) * PX_PER_IN} r={r} /> : <rect width={width * PX_PER_IN} height={height * PX_PER_IN} rx={rx} />}</clipPath></defs>}
      <g clipPath={round || rx > 0 ? `url(#${clipId})` : undefined}>
        {items.filter((item) => item.visible !== false && !item.reference).map((item) => (
          <ItemShape key={item.id} item={item} record={record} meta={meta} interactive={interactive} quiet={quiet} zoom={zoom}
            outline={interactive && selectedItemId === item.id ? "primary" : undefined} overridden={overriddenIds?.has(item.id)} />
        ))}
      </g>
      {finish && <FinishOverlay finish={finish} w={width * PX_PER_IN} h={height * PX_PER_IN} radius={radius} />}
    </svg>
  );
}
