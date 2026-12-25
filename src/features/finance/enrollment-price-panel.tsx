import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Plus } from "lucide-react";
import { StatusBadge } from "@/components/data/status-badge";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";
import { formatMinor } from "@/lib/money";
import { subscriptionTerms } from "@/server/queries/finance";
import { NewSubscriptionDialog } from "./dialogs";

/** On the enrollment page: the current monthly price, or a button to set one. */
export async function EnrollmentPricePanel({ enrollmentId, startsOn }: { enrollmentId: string; startsOn: string | null }) {
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const terms = await subscriptionTerms(enrollmentId);
  const current = terms.find((s) => !s.effective_to && s.status !== "cancelled");
  return (
    <section aria-labelledby="price-title" className="rounded-lg border bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="price-title" className="text-lg font-semibold">{t("finance.subscription.priceTitle")}</h2>
          {current ? (
            <p className="mt-1 text-sm text-muted-foreground">
              <span className="text-base font-semibold text-foreground tabular-nums">{formatMinor(Number(current.monthly_amount_minor ?? 0), locale)}</span>{" "}
              {t("finance.subscription.perMonth")} · {t("finance.subscription.billedOn", { day: current.billing_day ?? 1 })} ·{" "}
              {t("finance.subscription.since", { date: formatDate(current.effective_from, locale) })}
            </p>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">{t("finance.subscription.noPrice")}</p>
          )}
        </div>
        {current ? (
          <div className="flex items-center gap-3">
            {Number(current.overdue_count) > 0 && <StatusBadge tone="danger">{t("finance.status.overdue")}</StatusBadge>}
            {current.status === "paused" && <StatusBadge tone="warning">{t("finance.subStatus.paused")}</StatusBadge>}
            <Button variant="outline" size="sm" asChild>
              <Link href={`/subscriptions/${current.id}`}>{t("finance.subscription.openMonths")}</Link>
            </Button>
          </div>
        ) : (
          <NewSubscriptionDialog
            enrollmentId={enrollmentId}
            defaultFrom={startsOn}
            trigger={
              <Button size="sm">
                <Plus aria-hidden />
                {t("finance.subscription.setPrice")}
              </Button>
            }
          />
        )}
      </div>
    </section>
  );
}
