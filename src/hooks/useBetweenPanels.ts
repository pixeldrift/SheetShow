import { useEffect, useState } from "react";

/**
 * Padding that centers a dialog in the space between the two side drawers when they push the canvas (wide screens), so neither covers it.
 * On narrow screens the drawers float over the canvas and the dialog just centers in the window.
 */
export function useBetweenPanels(): React.CSSProperties {
  const [pad, setPad] = useState<{ left: number; right: number }>({ left: 0, right: 0 });
  useEffect(() => {
    const measure = () => {
      // Up to 850px wide the drawers float over the canvas (see 90-responsive.css), so the dialog centers in the window.
      if (window.matchMedia("(max-width:850px)").matches) return setPad({ left: 0, right: 0 });
      const side = (name: "left" | "right") => {
        const el = document.querySelector<HTMLElement>(`.drawer-slot.${name}`);
        if (!el || getComputedStyle(el).position !== "relative") return 0;
        const r = el.getBoundingClientRect();
        return name === "left" ? Math.max(0, r.right) : Math.max(0, window.innerWidth - r.left);
      };
      setPad({ left: side("left"), right: side("right") });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  return { paddingLeft: pad.left + 16, paddingRight: pad.right + 16 };
}
