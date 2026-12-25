"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/data/confirm-button";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import { disconnectCalendar, resolveConflict, retryFailed, syncNow } from "./actions";

function useRun() {
  const t = useTranslations();
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = <R,>(fn: () => Promise<ActionResult<R>>, success: (data: R | undefined) => string) =>
    start(async () => {
      const r = await fn();
      if (r.ok) toast.success(success(r.data));
      else toast.error(t.has(`errors.${r.error}`) ? t(`errors.${r.error}`) : t("errors.generic"));
      router.refresh();
    });
  return { pending, run };
}

export function SyncNowButton() {
  const t = useTranslations("calendarSync");
  const { pending, run } = useRun();
  return (
    <Button size="sm" disabled={pending} onClick={() => run(syncNow, (d) => t("synced", { sent: d?.sent ?? 0, changes: d?.changes ?? 0 }))}>
      <RefreshCw className={pending ? "animate-spin" : undefined} aria-hidden />
      {pending ? t("syncing") : t("syncNow")}
    </Button>
  );
}

export function RetryButton() {
  const t = useTranslations("calendarSync");
  const { pending, run } = useRun();
  return (
    <Button size="sm" variant="outline" disabled={pending} onClick={() => run(retryFailed, () => t("retried"))}>
      {t("retry")}
    </Button>
  );
}

export function DisconnectButton() {
  const t = useTranslations("calendarSync");
  return (
    <ConfirmButton
      label={t("disconnect")}
      title={t("disconnectTitle")}
      description={t("disconnectBody")}
      confirmLabel={t("disconnect")}
      action={disconnectCalendar}
      successMessage={t("disconnected")}
    />
  );
}

export function ConflictButtons({ id, canUseGoogleTime }: { id: string; canUseGoogleTime: boolean }) {
  const t = useTranslations("calendarSync");
  const { pending, run } = useRun();
  return (
    <span className="flex gap-1">
      {canUseGoogleTime && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => resolveConflict({ id, resolution: "use_google_time" }), () => t("resolved"))}>
          {t("useGoogleTime")}
        </Button>
      )}
      <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => resolveConflict({ id, resolution: "dismiss" }), () => t("resolved"))}>
        {t("keepApp")}
      </Button>
    </span>
  );
}
