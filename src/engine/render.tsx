import type { ReactElement } from "react";
import type { DesignItem, RecordMeta, RecordRow } from "../types";
import { PX_PER_IN } from "../lib/data";
import { ImageContext } from "../components/ImageContext";
import { ItemShape } from "../components/ItemShape";
import type { ImageLibrary } from "../hooks/useImageLibrary";
import { resolveInstance, type InstanceSource } from "../lib/instances";

/** How pictures in a design are found: the host's own library, or nothing (pictures then show their placeholder). */
export type ImageSource = Pick<ImageLibrary, "resolver" | "urlFor">;

type CardProps = {
  /** The objects to draw, already resolved for the record (see `resolveRecord`). */
  items: DesignItem[];
  record: RecordRow;
  meta: RecordMeta;
  /** Card size in inches. */
  width: number;
  height: number;
  /** Screen pixels per inch. Defaults to the editor's 96. */
  pixelsPerInch?: number;
  images?: ImageSource;
  className?: string;
};

/**
 * One card for one record as an SVG, with no editor around it: no selection, handles, hover marks or rulers. Embed it for previews;
 * the same drawing code prints the sheets. Fonts the design uses must be loaded by the host page.
 */
export function CardPreview({ items, record, meta, width, height, pixelsPerInch = PX_PER_IN, images, className }: CardProps): ReactElement {
  const scale = pixelsPerInch / PX_PER_IN;
  const content = (
    <svg className={className} width={width * pixelsPerInch} height={height * pixelsPerInch} viewBox={`0 0 ${width * PX_PER_IN} ${height * PX_PER_IN}`} role="img" aria-label="Card preview" style={{ overflow: "hidden" }}>
      {items.filter((item) => item.visible !== false && !item.reference).map((item) => (
        <ItemShape key={item.id} item={item} record={record} meta={meta} zoom={scale} quiet />
      ))}
    </svg>
  );
  return images ? <ImageContext.Provider value={images}>{content}</ImageContext.Provider> : content;
}

/**
 * What a record shows: its template (picked by the rules), the conditional rules for its values, then its own override.
 * Feed the result's `items` to `CardPreview`.
 */
export const resolveRecord = (source: InstanceSource, record: RecordRow, index: number, meta: RecordMeta, slot = index) => resolveInstance(source, record, index, slot, meta);
