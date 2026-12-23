import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type MenuEntry =
  | "sep"
  | { label: string; icon?: ReactNode; /** Shown on the right, e.g. Ctrl+C. */ hint?: string; onClick: () => void; disabled?: boolean; danger?: boolean };

type Props = { x: number; y: number; entries: MenuEntry[]; onClose: () => void };

/** A right-click menu at the pointer. It stays on screen, closes on any outside press, Escape, scroll or resize, and works with the arrow keys. */
export function ContextMenu({ x, y, entries, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });
  const [active, setActive] = useState(-1);
  const rows = entries.map((e, i) => [e, i] as const).filter(([e]) => e !== "sep" && !e.disabled).map(([, i]) => i);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPos({ left: Math.max(4, Math.min(x, window.innerWidth - r.width - 4)), top: Math.max(4, Math.min(y, window.innerHeight - r.height - 4)) });
  }, [x, y, entries.length]);

  useEffect(() => {
    const away = (e: Event) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive((cur) => { const at = rows.indexOf(cur); const next = e.key === "ArrowDown" ? (at + 1) % rows.length : (at <= 0 ? rows.length - 1 : at - 1); return rows[next]; });
      } else if (e.key === "Enter" && active >= 0) {
        e.preventDefault();
        const entry = entries[active];
        if (entry !== "sep" && !entry.disabled) { onClose(); entry.onClick(); }
      }
    };
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("contextmenu", away, true);
    window.addEventListener("wheel", onClose, { passive: true });
    window.addEventListener("resize", onClose);
    window.addEventListener("blur", onClose);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", away, true);
      window.removeEventListener("contextmenu", away, true);
      window.removeEventListener("wheel", onClose);
      window.removeEventListener("resize", onClose);
      window.removeEventListener("blur", onClose);
      window.removeEventListener("keydown", key, true);
    };
  });

  return createPortal(
    <div ref={ref} className="context-menu" role="menu" style={pos} onContextMenu={(e) => e.preventDefault()}>
      {entries.map((entry, i) => entry === "sep"
        ? <div key={i} className="menu-sep" role="separator" />
        : (
          <button key={i} role="menuitem" disabled={entry.disabled} className={`${entry.danger ? "danger" : ""}${active === i ? " active" : ""}`} onPointerEnter={() => setActive(i)}
            onClick={() => { onClose(); entry.onClick(); }}>
            <span className="cm-icon">{entry.icon}</span><span className="cm-label">{entry.label}</span>{entry.hint && <kbd>{entry.hint}</kbd>}
          </button>
        ))}
    </div>,
    document.body,
  );
}
