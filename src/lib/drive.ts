/**
 * Google Drive: save a project file to your own Drive and open it again.
 *
 * Sign-in uses Google Identity Services in the browser. The only permission asked for is `drive.file`, which lets SheetShow see
 * just the files it created itself, never the rest of your Drive. Nothing goes through a SheetShow server.
 * A deployment turns this on by building with `VITE_GOOGLE_CLIENT_ID` set to a Google OAuth web client ID (see docs/google-drive.md).
 */
const SCOPE = "https://www.googleapis.com/auth/drive.file";
const API = "https://www.googleapis.com/drive/v3";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3";
export const PROJECT_MIME = "application/octet-stream";

export const driveClientId = (): string => ((import.meta as { env?: Record<string, string | undefined> }).env?.VITE_GOOGLE_CLIENT_ID ?? "").trim();
export const driveConfigured = () => driveClientId().length > 0;

export type DriveFile = { id: string; name: string; modifiedTime: string; size?: string };

/** A value safe inside a single-quoted Drive search term. */
export const escapeQuery = (value: string) => value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

/** The body of a multipart upload that sets a file's name and contents in one request. */
export function multipartBody(metadata: Record<string, unknown>, blob: Blob, boundary: string): Blob {
  return new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${blob.type || PROJECT_MIME}\r\n\r\n`, blob, `\r\n--${boundary}--`]);
}

type TokenResponse = { access_token?: string; expires_in?: number; error?: string; error_description?: string };
type TokenClient = { requestAccessToken: (options?: { prompt?: string }) => void };
declare global { interface Window { google?: { accounts: { oauth2: { initTokenClient: (config: { client_id: string; scope: string; callback: (r: TokenResponse) => void; error_callback?: (e: { type?: string; message?: string }) => void }) => TokenClient; revoke: (token: string, done?: () => void) => void } } } } }

let script: Promise<void> | null = null;
const loadScript = () => (script ??= new Promise<void>((resolve, reject) => {
  if (window.google?.accounts) return resolve();
  const el = document.createElement("script");
  el.src = "https://accounts.google.com/gsi/client";
  el.async = true;
  el.onload = () => resolve();
  el.onerror = () => { script = null; reject(new Error("Google sign-in could not be loaded. Check your connection and try again.")); };
  document.head.appendChild(el);
}));

let token: { value: string; expires: number } | null = null;
const HINT = "sheetshow.driveSignedIn";
const remember = (on: boolean) => { try { on ? localStorage.setItem(HINT, "1") : localStorage.removeItem(HINT); } catch { /* storage unavailable */ } };
export const driveSignedInBefore = () => { try { return localStorage.getItem(HINT) === "1"; } catch { return false; } };

/** An access token, asking Google (a popup the first time) when there is none or it has expired. Must run from a tap or click. */
export async function driveToken(): Promise<string> {
  if (token && token.expires > Date.now() + 30_000) return token.value;
  if (!driveConfigured()) throw new Error("Google Drive isn't set up for this copy of SheetShow yet.");
  await loadScript();
  return new Promise<string>((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: driveClientId(),
      scope: SCOPE,
      callback: (r) => {
        if (!r.access_token) return reject(new Error(r.error_description || "Google didn't allow access to Drive."));
        token = { value: r.access_token, expires: Date.now() + (r.expires_in ?? 3600) * 1000 };
        remember(true);
        resolve(r.access_token);
      },
      error_callback: (e) => reject(new Error(e.type === "popup_closed" ? "Sign-in was cancelled." : e.message || "Google sign-in failed.")),
    });
    client.requestAccessToken({ prompt: token || driveSignedInBefore() ? "" : "consent" });
  });
}

export function driveSignOut() {
  const t = token?.value;
  token = null;
  remember(false);
  if (t && window.google?.accounts) window.google.accounts.oauth2.revoke(t);
}

async function call(path: string, init: RequestInit = {}, upload = false): Promise<Response> {
  const response = await fetch(`${upload ? UPLOAD : API}${path}`, { ...init, headers: { ...(init.headers ?? {}), Authorization: `Bearer ${await driveToken()}` } });
  if (response.status === 401) { token = null; throw new Error("Your Google sign-in expired. Try again."); }
  if (!response.ok) {
    let detail = "";
    try { detail = (await response.json())?.error?.message ?? ""; } catch { /* not JSON */ }
    throw new Error(`Google Drive said no${detail ? `: ${detail}` : ` (${response.status})`}.`);
  }
  return response;
}

/** Projects this app saved to the person's Drive, newest first. */
export async function listDriveProjects(): Promise<DriveFile[]> {
  const q = encodeURIComponent("trashed=false and name contains '.sheetshow'");
  const r = await call(`/files?q=${q}&orderBy=modifiedTime%20desc&pageSize=50&fields=files(id,name,modifiedTime,size)&spaces=drive`);
  return (await r.json()).files ?? [];
}

/** Saves a project file: replaces the one with the same name this app saved before (Drive keeps the earlier versions), or makes a new one. */
export async function saveToDrive(file: { name: string; blob: Blob }): Promise<void> {
  const q = encodeURIComponent(`trashed=false and name='${escapeQuery(file.name)}'`);
  const found: DriveFile[] = (await (await call(`/files?q=${q}&fields=files(id)&pageSize=1`)).json()).files ?? [];
  const boundary = `sheetshow${Math.random().toString(36).slice(2)}`;
  const headers = { "Content-Type": `multipart/related; boundary=${boundary}` };
  if (found[0]) await call(`/files/${found[0].id}?uploadType=multipart&fields=id`, { method: "PATCH", headers, body: multipartBody({ name: file.name }, file.blob, boundary) }, true);
  else await call(`/files?uploadType=multipart&fields=id`, { method: "POST", headers, body: multipartBody({ name: file.name, mimeType: PROJECT_MIME }, file.blob, boundary) }, true);
}

/** A saved project downloaded as a file ready to open. */
export async function openFromDrive(entry: DriveFile): Promise<File> {
  const blob = await (await call(`/files/${entry.id}?alt=media`)).blob();
  return new File([blob], entry.name, { type: blob.type });
}

// ── Shared links: open files and folders shared as "anyone with the link", with no sign-in ────────────────────────
export const driveApiKey = (): string => ((import.meta as { env?: Record<string, string | undefined> }).env?.VITE_GOOGLE_API_KEY ?? "").trim();
export const driveLinksConfigured = () => driveApiKey().length > 0;

export type DriveLink = { kind: "file" | "folder"; id: string };

/** What a pasted Drive address points at: a share link, an open?id= link, or a bare id. */
export function parseDriveLink(input: string): DriveLink | null {
  const text = input.trim();
  const folder = text.match(/\/folders\/([a-zA-Z0-9_-]{15,})/);
  if (folder) return { kind: "folder", id: folder[1] };
  const file = text.match(/\/file\/d\/([a-zA-Z0-9_-]{15,})/) ?? text.match(/[?&]id=([a-zA-Z0-9_-]{15,})/) ?? text.match(/^([a-zA-Z0-9_-]{25,})$/);
  return file ? { kind: "file", id: file[1] } : null;
}

export type SharedEntry = DriveFile & { mimeType?: string };
const FOLDER_MIME = "application/vnd.google-apps.folder";
export const isDriveFolder = (e: SharedEntry) => e.mimeType === FOLDER_MIME;

async function shared(path: string): Promise<Response> {
  const key = driveApiKey();
  if (!key) throw new Error("Opening Drive links isn't set up for this copy of SheetShow yet.");
  const response = await fetch(`${API}${path}${path.includes("?") ? "&" : "?"}key=${encodeURIComponent(key)}`);
  if (response.status === 404 || response.status === 403) throw new Error("That link isn't shared with “anyone with the link”, or it doesn't exist. Ask the owner to share it that way.");
  if (!response.ok) throw new Error(`Google Drive couldn't open that link (${response.status}).`);
  return response;
}

/** The name of a shared file, or its folder contents, so the person can confirm before anything opens. */
export async function sharedInfo(link: DriveLink): Promise<{ folder: boolean; name: string; entries: SharedEntry[] }> {
  const meta: SharedEntry = await (await shared(`/files/${link.id}?fields=id,name,mimeType,modifiedTime,size`)).json();
  if (!isDriveFolder(meta)) return { folder: false, name: meta.name, entries: [meta] };
  const q = encodeURIComponent(`'${escapeQuery(link.id)}' in parents and trashed=false`);
  const list = await (await shared(`/files?q=${q}&orderBy=name&pageSize=200&fields=files(id,name,mimeType,modifiedTime,size)`)).json();
  const entries: SharedEntry[] = (list.files ?? []).filter((f: SharedEntry) => /\.sheetshow$/i.test(f.name));
  return { folder: true, name: meta.name, entries };
}

export async function openShared(entry: SharedEntry): Promise<File> {
  const blob = await (await shared(`/files/${entry.id}?alt=media`)).blob();
  return new File([blob], entry.name, { type: blob.type });
}
