import { useEffect, useState } from "react";
import { onAsk, type ConfirmOptions } from "../lib/ask";
import { ConfirmDialog } from "./ConfirmDialog";

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

/** Shows the question of the latest askConfirm call. Mounted once, near the top of the app. */
export function ConfirmHost() {
  const [pending, setPending] = useState<Pending | null>(null);
  useEffect(() => { onAsk(setPending); return () => onAsk(null); }, []);
  if (!pending) return null;
  const done = (ok: boolean) => { pending.resolve(ok); setPending(null); };
  return <ConfirmDialog {...pending} onConfirm={() => done(true)} onCancel={() => done(false)} />;
}
