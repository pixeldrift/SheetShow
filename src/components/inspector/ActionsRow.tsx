import { Copy, Lock, Trash2, Unlock } from "lucide-react";
import type { ObjectCtx } from "./objectContext";

export function ActionsRow({ c }: { c: ObjectCtx }) {
  const { item, multi, instanceMode, onUpdate, onDuplicate, onDelete } = c;
  return (
    <>
      {!instanceMode && !multi && <div className="property-actions">
        <button onClick={onDuplicate}><Copy size={14} /> Duplicate</button>
        <button onClick={() => onUpdate(item.id, { locked: !item.locked })}>{item.locked ? <Unlock size={14} /> : <Lock size={14} />} {item.locked ? "Unlock" : "Lock"}</button>
        <button className="danger" onClick={onDelete}><Trash2 size={14} /> Delete</button>
      </div>}
    </>
  );
}
