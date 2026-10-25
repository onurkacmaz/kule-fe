import { ChevronLeftIcon } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { PublicIncident } from "@/components/public-status/public-incident";
import { PublicLocale, publicPageLocale } from "@/components/public-status/public-locale";
import { Button } from "@/components/ui/button";
import type { PublicIncidentHistory } from "@/lib/api/types";

/** Every incident of a status page, newest first, a page at a time. */
export async function PublicHistoryView({
  history,
  page,
  lastPage,
  base,
}: {
  history: PublicIncidentHistory;
  page: number;
  lastPage: number;
  /** The status page's address: "/status/<slug>", or "/" on its custom domain. */
  base: string;
}) {
  const locale = await publicPageLocale(history.language);
  const t = await getTranslations({ locale, namespace: "publicStatus" });
  const historyHref = (number: number) => `${base === "/" ? "" : base}/history?page=${number}`;

  return (
    <PublicLocale locale={locale}>
      <div className="min-h-dvh bg-muted/30">
        <div className="mx-auto grid max-w-3xl gap-6 px-4 py-8 sm:px-6 sm:py-12">
          <header className="grid gap-2">
            <Link
              href={base}
              className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              <ChevronLeftIcon className="size-4" aria-hidden="true" />
              {history.title}
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight">{t("history.title")}</h1>
          </header>

          {history.incidents.length === 0 ? (
            <p className="rounded-xl border bg-card px-5 py-4 text-sm text-muted-foreground shadow-xs">
              {t("history.empty")}
            </p>
          ) : (
            <div className="grid gap-3">
              {history.incidents.map((incident) => (
                <PublicIncident
                  key={`${incident.monitor}-${incident.started_at}`}
                  incident={incident}
                  timeZone={history.timezone}
                  locale={locale}
                />
              ))}
            </div>
          )}

          {lastPage > 1 ? (
            <nav className="flex items-center justify-between gap-4" aria-label={t("history.pages")}>
              {page > 1 ? (
                <Button variant="outline" size="sm" asChild>
                  <Link href={historyHref(page - 1)}>{t("history.newer")}</Link>
                </Button>
              ) : (
                <span />
              )}
              <span className="text-sm text-muted-foreground">{t("history.page", { page, total: lastPage })}</span>
              {page < lastPage ? (
                <Button variant="outline" size="sm" asChild>
                  <Link href={historyHref(page + 1)}>{t("history.older")}</Link>
                </Button>
              ) : (
                <span />
              )}
            </nav>
          ) : null}
        </div>
      </div>
    </PublicLocale>
  );
}
