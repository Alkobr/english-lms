"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { backgroundSync } from "./actions";

/**
 * While the app is open, checks Google for changes about every 5 minutes (until push notifications
 * work on a public address). Renders nothing; does nothing if Google is not connected.
 */
export function SyncHeartbeat() {
  const router = useRouter();
  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      const r = await backgroundSync().catch(() => null);
      if (!stopped && r?.ok && r.data?.changed) router.refresh();
    };
    const first = setTimeout(tick, 15_000);
    const every = setInterval(tick, 5 * 60_000);
    return () => {
      stopped = true;
      clearTimeout(first);
      clearInterval(every);
    };
  }, [router]);
  return null;
}
