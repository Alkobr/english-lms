import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { MonthGrid, TimeGrid } from "@/features/sessions/calendar-views";
import { SessionList } from "@/features/sessions/session-list";
import type { Locale } from "@/i18n/config";
import { businessToday, ISO_DATE } from "@/lib/dates";
import { CALENDAR_VIEWS, rangeLabel, stepAnchor, viewRange, weekDays, type CalendarView } from "@/lib/schedule";
import { cn } from "@/lib/utils";
import { requireStaff } from "@/server/auth/session";
import { str, type SearchParams } from "@/server/queries/common";
import { sessionsInRange } from "@/server/queries/sessions";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.sessions");
  return { title: t("title") };
}

export default async function SessionsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const sp = await searchParams;
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const viewParam = str(sp.view);
  const view: CalendarView = (CALENDAR_VIEWS as readonly string[]).includes(viewParam ?? "") ? (viewParam as CalendarView) : "week";
  const dateParam = str(sp.date);
  const today = businessToday();
  const anchor = dateParam && ISO_DATE.test(dateParam) ? dateParam : today;
  const { from, to } = viewRange(view, anchor, locale);
  const sessions = await sessionsInRange(from, to);
  const visible = view === "list" ? sessions : sessions.filter((s) => s.status !== "cancelled");
  const href = (v: CalendarView, d: string) => `/sessions?view=${v}&date=${d}`;

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("pages.sessions.title")}
        description={t("pages.sessions.description")}
        actions={
          <Button size="sm" asChild>
            <Link href={`/sessions/new?date=${anchor >= today ? anchor : today}`}>
              <Plus aria-hidden />
              {t("sessions.new")}
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border bg-card p-2.5">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="size-8" asChild>
            <Link href={href(view, stepAnchor(view, anchor, -1))} aria-label={t("sessions.calendar.previous")}>
              <ChevronLeft className="rtl:rotate-180" aria-hidden />
            </Link>
          </Button>
          <Button variant="ghost" size="icon" className="size-8" asChild>
            <Link href={href(view, stepAnchor(view, anchor, 1))} aria-label={t("sessions.calendar.next")}>
              <ChevronRight className="rtl:rotate-180" aria-hidden />
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href={href(view, today)}>{t("sessions.calendar.today")}</Link>
          </Button>
        </div>
        <h2 className="text-[17px] font-semibold tabular-nums" aria-live="polite">{rangeLabel(view, anchor, locale)}</h2>
        <ul className="hidden items-center gap-3 text-xs text-muted-foreground xl:flex" aria-label={t("sessions.calendar.legend")}>
          <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-primary" aria-hidden />{t("enums.deliveryType.individual")}</li>
          <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-info" aria-hidden />{t("enums.deliveryType.group")}</li>
          <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-warning" aria-hidden />{t("enums.sessionType.assessment")}</li>
        </ul>
        <nav aria-label={t("sessions.calendar.views")} className="ms-auto flex rounded-md bg-muted p-0.5">
          {CALENDAR_VIEWS.map((v) => (
            <Link
              key={v}
              href={href(v, anchor)}
              aria-current={v === view ? "page" : undefined}
              className={cn(
                "rounded-[5px] px-3 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground",
                v === view && "bg-card font-medium text-foreground shadow-sm",
              )}
            >
              {t(`sessions.calendar.view.${v}`)}
            </Link>
          ))}
        </nav>
      </div>

      {view !== "list" && (
        <p className="text-xs text-muted-foreground">
          {visible.length === 0 ? t("sessions.emptyBody") : t("sessions.calendar.clickHint")}
        </p>
      )}

      {view === "week" && <TimeGrid days={weekDays(anchor, locale)} sessions={visible} />}
      {view === "day" && <TimeGrid days={[anchor]} sessions={visible} />}
      {view === "month" && <MonthGrid anchor={anchor} sessions={visible} />}
      {view === "list" &&
        (visible.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title={t("sessions.emptyTitle")}
            description={t("sessions.emptyBody")}
          />
        ) : (
          <SessionList sessions={visible} />
        ))}
    </div>
  );
}
