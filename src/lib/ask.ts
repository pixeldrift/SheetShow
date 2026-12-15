export type ConfirmOptions = { title: string; message: string; confirmLabel: string; danger?: boolean };
type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

let listener: ((pending: Pending | null) => void) | null = null;

/** The ConfirmHost (mounted once in the app) registers here to show questions. */
export const onAsk = (fn: ((pending: Pending | null) => void) | null) => { listener = fn; };

/** Asks a yes/no question in the app's own dialog. Resolves true when confirmed. Falls back to the browser's box if no host is mounted. */
export function askConfirm(options: ConfirmOptions): Promise<boolean> {
  if (!listener) return Promise.resolve(window.confirm(`${options.title}\n${options.message}`));
  return new Promise((resolve) => listener!({ ...options, resolve }));
}
