import { useState } from "react";

export type DialogName = "newProject" | "paste" | "sheets" | "gallery" | "help" | "welcome" | "records" | "save" | "wizard";

/** Which dialogs (and the records drawer) are open. Purely interface state: nothing here is saved with the document. */
export function useDialogs(welcomeOpen: boolean) {
  const [open, setOpen] = useState<Record<DialogName, boolean>>({ newProject: false, paste: false, sheets: false, gallery: false, help: false, welcome: welcomeOpen, records: false, save: false, wizard: false });
  const set = (name: DialogName, value: boolean) => setOpen((all) => (all[name] === value ? all : { ...all, [name]: value }));
  return { ...open, set };
}
