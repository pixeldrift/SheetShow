import { downloadBlob } from "./storage";
import { driveConfigured, saveToDrive } from "./drive";

/**
 * Where a project can be saved to and opened from. The editor only talks to this list, so a new place (Google Drive, accounts,
 * a host app like BirdBox) is one more entry here and needs no changes to the dialogs or menus.
 * `available: false` shows the place as "coming soon" without letting anyone choose it.
 */
export type ProjectLocation = {
  id: string;
  label: string;
  detail: string;
  available: boolean;
  /** Writes the finished project file. Rejects with a message for the person if it cannot. */
  save?: (file: { name: string; blob: Blob }) => Promise<void>;
  /** Lets the person choose a saved project and returns it as a file to open, or null if they backed out. */
  open?: () => Promise<File | null>;
};

export const DEVICE: ProjectLocation = {
  id: "device",
  label: "This device",
  detail: "Downloads one .sheetshow file you can open again from the project menu, on any device.",
  available: true,
  save: async ({ name, blob }) => downloadBlob(blob, name),
};

export const GOOGLE_DRIVE: ProjectLocation = {
  id: "google-drive",
  label: "Google Drive",
  detail: "Save to your own Drive and reopen from anywhere. SheetShow only sees the files it saves.",
  /** On when this copy of SheetShow was built with a Google client ID. */
  get available() { return driveConfigured(); },
  save: saveToDrive,
};

/** In the order they are offered. Add a place by adding it here (and turning `available` on once it works). */
export const LOCATIONS: ProjectLocation[] = [DEVICE, GOOGLE_DRIVE];

export const locationById = (id: string) => LOCATIONS.find((l) => l.id === id);

/** Saves a project file to a place, refusing places that are not ready or cannot save. */
export async function saveTo(id: string, file: { name: string; blob: Blob }): Promise<void> {
  const place = locationById(id);
  if (!place || !place.available || !place.save) throw new Error(`${place?.label ?? "That place"} is not available yet.`);
  await place.save(file);
}
