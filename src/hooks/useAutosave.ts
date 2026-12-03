import { useEffect, useState } from "react";
import type { Project } from "../types";
import { saveProject } from "../lib/storage";

/** Saves the project to this browser shortly after it stops changing. Returns whether the last save worked. */
export function useAutosave(snapshot: () => Project, delay = 600): "saved" | "error" {
  const [state, setState] = useState<"saved" | "error">("saved");
  useEffect(() => {
    const timer = window.setTimeout(() => setState(saveProject(snapshot()) ? "saved" : "error"), delay);
    return () => window.clearTimeout(timer);
  }); // runs after every render: the snapshot reads the latest document
  return state;
}
