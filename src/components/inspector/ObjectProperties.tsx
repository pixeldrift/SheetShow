import type { CharStyle, DesignItem } from "../../types";
import { selectionStyle } from "../../lib/runs";
import type { FontLibrary } from "../../hooks/useFontLibrary";
import { MixedContext } from "../Fields";
import { RepeaterSection } from "./RepeaterSection";
import { CropSection, EffectsSection, ImageColorSection, LineSection, PictureSection, ShapeStyleSection, type ImageTools } from "../ItemStyleSections";
import { ConditionsSection } from "../ConditionsSection";
import type { Props, MultiInfo } from "./types";
import { NO_MIXED } from "./types";
import type { ObjectCtx } from "./objectContext";
import { ConvertRow } from "./ConvertRow";
import { ContentSection } from "./ContentSection";
import { TypographySection } from "./TypographySection";
import { PositionSection } from "./PositionSection";
import { CodeSection } from "./CodeSection";
import { ActionsRow } from "./ActionsRow";

export function ItemProperties({ onRelease, onCopiesToLayers, onEditRepeater, text: tx, cropState, multi, item, onUpdate, onDuplicate, onDelete, fontLibrary, imageTools, fitNote, instanceMode, onFitReview }: { onRelease?: () => void; onCopiesToLayers?: () => void; onEditRepeater?: (id: string) => void; text?: Props["text"]; cropState?: Props["crop"]; multi?: MultiInfo; instanceMode?: boolean; onFitReview?: () => void; fitNote?: { text: string; bad: boolean } | null; imageTools: ImageTools; item: DesignItem; onUpdate: Props["onUpdate"]; onDuplicate: () => void; onDelete: () => void; fontLibrary: FontLibrary }) {
  const patch = (p: Partial<DesignItem>, key?: string) => onUpdate(item.id, p, key ?? `prop:${item.id}:${Object.keys(p).join()}`);
  // With several objects selected, `item` is a merge of them: values that differ are left blank and listed in `multi.mixed`.
  const isText = multi ? multi.allText : item.type === "text";
  const isImage = multi ? multi.allImage : item.type === "image";
  // Character styles: with a highlighted range the Typography section shows and changes just that range; otherwise the whole text.
  const ranged = !multi && !!tx && !item.field && item.type === "text" && !!tx.sel && tx.sel.id === item.id && tx.sel.to > tx.sel.from ? tx!.sel! : null;
  const styled = !multi && !item.field && item.type === "text" && (!!ranged || !!item.runs?.length) ? selectionStyle(item, ranged?.from ?? 0, ranged?.to ?? (item.text ?? "").length) : null;
  const view: DesignItem = styled ? { ...item, ...styled.style } : item;
  const mixedSet = styled && styled.mixed.size ? new Set([...(multi?.mixed ?? []), ...styled.mixed]) : multi?.mixed ?? NO_MIXED;
  const setChar = (change: CharStyle) => (multi || !tx ? patch(change as Partial<DesignItem>) : tx.onChar(item.id, change));
  const mixed = (k: string) => mixedSet.has(k);
  const c: ObjectCtx = { item, view, multi, tx, ranged, styled, patch, setChar, mixed, imageTools, fontLibrary, fitNote, instanceMode, onFitReview, onUpdate, onDuplicate, onDelete, isText, isImage };
  return (
    <MixedContext.Provider value={mixedSet}>
    <>
      <ConvertRow c={c} />
      {isText && (
        <>
          <ContentSection c={c} />
          <TypographySection c={c} />
        </>
      )}

      {item.type === "repeater" && !multi && <RepeaterSection item={item} patch={patch} onRelease={onRelease} onCopiesToLayers={onCopiesToLayers} onEdit={onEditRepeater ? () => onEditRepeater(item.id) : undefined} />}
      {item.type === "code" && !multi && <CodeSection item={item} patch={patch} tools={imageTools} />}
      {isImage && !multi && <PictureSection item={item} patch={patch} tools={imageTools} />}
      {isImage && !multi && cropState && <CropSection item={item} patch={patch} active={cropState.id === item.id} onToggle={() => cropState.onToggle(item.id)} />}
      {isImage && <ImageColorSection item={item} patch={patch} />}
      {item.type === "line" ? <LineSection item={item} patch={patch} /> : item.type === "code" || item.type === "repeater" ? null : <ShapeStyleSection item={item} patch={patch} />}
      <EffectsSection item={item} patch={patch} />
      {!instanceMode && !multi && <ConditionsSection item={item} patch={patch} fields={imageTools.columns} records={imageTools.records} record={imageTools.record} />}
      <PositionSection c={c} />
      <ActionsRow c={c} />
    </>
    </MixedContext.Provider>
  );
}
