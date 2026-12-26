import { useState } from "react";

export type DialogName = "newProject" | "paste" | "sheets" | "gallery" | "help" | "welcome" | "records" | "save";

/** Which dialogs (and the records drawer) are open. Purely interface state: nothing here is saved with the document. */
export function useDialogs(welcomeOpen: boolean, galleryOpen = false) {
  const [open, setOpen] = useState<Record<DialogName, boolean>>({ newProject: false, paste: false, sheets: false, gallery: galleryOpen, help: false, welcome: welcomeOpen, records: false, save: false });
  const set = (name: DialogName, value: boolean) => setOpen((all) => (all[name] === value ? all : { ...all, [name]: value }));
  return { ...open, set };
}
