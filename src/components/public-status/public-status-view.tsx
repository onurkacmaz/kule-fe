import { CircleCheckIcon, CircleHelpIcon, OctagonAlertIcon, TriangleAlertIcon } from "lucide-react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { BrandMark } from "@/components/brand";
import { UptimeBars } from "@/components/monitors/uptime-bars";
import { LocaleSwitcher, ThemeSwitcher } from "@/components/preferences";
import { AutoRefresh } from "@/components/public-status/auto-refresh";
import type { PublicStatusPage } from "@/lib/api/types";
import { APP_NAME } from "@/lib/config";
import { formatDuration, formatUptime } from "@/lib/format";
import { incidentUpdateTones } from "@/lib/incident-updates";
import { cn } from "@/lib/utils";

const HISTORY_DAYS = 30;
const HEX_COLOR = /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i;

const overallStyles = {
  operational: { icon: CircleCheckIcon, tone: "border-up/30 bg-up/8", iconTone: "text-up" },
  partial_outage: { icon: TriangleAlertIcon, tone: "border-paused/40 bg-paused/10", iconTone: "text-paused" },
  major_outage: { icon: OctagonAlertIcon, tone: "border-down/30 bg-down/8", iconTone: "text-down" },
  unknown: { icon: CircleHelpIcon, tone: "bg-muted/50", iconTone: "text-muted-foreground" },
} as const;

const monitorTones = {
  operational: { dot: "bg-up", text: "text-up" },
  outage: { dot: "bg-down", text: "text-down" },
  unknown: { dot: "bg-pending", text: "text-muted-foreground" },
} as const;

export async function PublicStatusView({ page }: { page: PublicStatusPage }) {
  const t = await getTranslations("publicStatus");
  const unit = await getTranslations("common.time");
  const format = await getFormatter();
  const locale = await getLocale();

  const accent =
    page.branding?.accent_color && HEX_COLOR.test(page.branding.accent_color) ? page.branding.accent_color : null;
  const logo = page.branding?.logo_url?.startsWith("https://") ? page.branding.logo_url : null;
  const overall = overallStyles[page.status] ?? overallStyles.unknown;
  const OverallIcon = overall.icon;
  const dateTime = (value: string) =>
    format.dateTime(new Date(value), { dateStyle: "medium", timeStyle: "short", timeZone: page.timezone });

  return (
    <div className="min-h-dvh bg-muted/30" style={accent ? ({ "--brand": accent } as React.CSSProperties) : undefined}>
      <AutoRefresh seconds={60} />
      {accent ? <div className="h-1 bg-(--brand)" aria-hidden="true" /> : null}

      <div className="mx-auto grid max-w-3xl gap-8 px-4 py-8 sm:px-6 sm:py-12">
        <header className="grid gap-6">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- the logo is any https URL the customer chose, so next/image cannot allow-list it.
            <img
              src={logo}
              alt=""
              referrerPolicy="no-referrer"
              className="h-8 w-auto max-w-48 object-contain object-left"
            />
          ) : null}
          <div className="flex items-start justify-between gap-4">
            <div className="grid min-w-0 gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{page.title}</h1>
              {page.description ? <p className="text-pretty text-muted-foreground">{page.description}</p> : null}
            </div>
            <div className="-mr-2 flex shrink-0 items-center">
              <LocaleSwitcher />
              <ThemeSwitcher />
            </div>
          </div>
        </header>

        <section
          className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-5 py-4", overall.tone)}
          aria-live="polite"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <OverallIcon className={cn("size-6 shrink-0", overall.iconTone)} aria-hidden="true" />
            <p className="text-lg font-semibold tracking-tight">{t(`overall.${page.status}`)}</p>
          </div>
          <p className="text-sm text-muted-foreground">
            {t("updated", {
              time: format.dateTime(new Date(page.generated_at), { timeStyle: "short", timeZone: page.timezone }),
            })}
          </p>
        </section>

        {page.monitors.length > 0 ? (
          <section className="overflow-hidden rounded-xl border bg-card shadow-xs">
            <ul className="divide-y">
              {page.monitors.map((monitor) => {
                const tone = monitorTones[monitor.status] ?? monitorTones.unknown;

                return (
                  <li key={monitor.id} className="grid gap-3 px-5 py-4">
                    <div className="flex items-center justify-between gap-4">
                      <h2 className="min-w-0 truncate font-medium">{monitor.name}</h2>
                      <span className={cn("flex shrink-0 items-center gap-2 text-sm font-medium", tone.text)}>
                        <span className={cn("size-2 rounded-full", tone.dot)} aria-hidden="true" />
                        {t(`monitor.${monitor.status}`)}
                      </span>
                    </div>
                    <UptimeBars
                      days={monitor.history}
                      count={HISTORY_DAYS}
                      timeZone={page.timezone}
                      className="h-8 gap-0.5"
                    />
                    <div className="flex items-center justify-between gap-4 text-xs text-muted-foreground">
                      <span>{t("daysAgo", { count: HISTORY_DAYS })}</span>
                      <span className="font-medium text-foreground tabular-nums">
                        {monitor.uptime_percentage === null
                          ? t("monitor.unknown")
                          : t("uptime", { value: formatUptime(monitor.uptime_percentage, locale) })}
                      </span>
                      <span>{t("today")}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <section className="grid gap-3">
          <h2 className="text-base font-semibold tracking-tight">{t("incidents")}</h2>
          {page.incidents.length === 0 ? (
            <p className="rounded-xl border bg-card px-5 py-4 text-sm text-muted-foreground shadow-xs">
              {t("noIncidents")}
            </p>
          ) : (
            <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-xs">
              {page.incidents.map((incident) => {
                const ongoing = incident.resolved_at === null;
                // Absent while the API runs a version without incident updates.
                const updates = incident.updates ?? [];
                const duration = formatDuration(incident.duration_seconds, unit);

                return (
                  <li key={`${incident.monitor}-${incident.started_at}`} className="grid gap-4 px-5 py-4">
                    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                      <div className="grid min-w-0 gap-1">
                        <p className="font-medium">
                          {incident.title ?? t("incidentTitle", { monitor: incident.monitor })}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {incident.title ? <>{t("affects", { monitor: incident.monitor })} · </> : null}
                          <time dateTime={incident.started_at}>{dateTime(incident.started_at)}</time>
                          {incident.resolved_at ? (
                            <>
                              {" – "}
                              <time dateTime={incident.resolved_at}>{dateTime(incident.resolved_at)}</time>
                            </>
                          ) : null}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-sm sm:grid sm:justify-items-end sm:gap-1">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
                            ongoing
                              ? "bg-down/10 text-down ring-down/25"
                              : "bg-muted text-muted-foreground ring-border",
                          )}
                        >
                          <span
                            className={cn("size-1.5 rounded-full", ongoing ? "bg-down" : "bg-up")}
                            aria-hidden="true"
                          />
                          {ongoing ? t("ongoing") : t("resolved")}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {ongoing ? t("startedAgo", { duration }) : t("lasted", { duration })}
                        </span>
                      </div>
                    </div>
                    {updates.length > 0 ? (
                      <ol className="grid gap-3 border-l-2 pl-4">
                        {updates.map((update) => {
                          const updateTone = incidentUpdateTones[update.status] ?? incidentUpdateTones.monitoring;

                          return (
                            <li key={`${update.created_at}-${update.status}`} className="grid gap-1">
                              <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                                <span className={cn("inline-flex items-center gap-1.5 font-medium", updateTone.text)}>
                                  <span className={cn("size-1.5 rounded-full", updateTone.dot)} aria-hidden="true" />
                                  {t(`updateStatus.${update.status}`)}
                                </span>
                                <time dateTime={update.created_at} className="text-muted-foreground">
                                  {dateTime(update.created_at)}
                                </time>
                              </p>
                              <p className="text-sm break-words whitespace-pre-line text-foreground/90">
                                {update.message}
                              </p>
                            </li>
                          );
                        })}
                      </ol>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t pt-6 text-xs text-muted-foreground">
          <span>{t("timezone", { timezone: page.timezone })}</span>
          <span className="flex items-center gap-1.5">
            <BrandMark className="size-3.5" />
            {t("poweredBy", { app: APP_NAME })}
          </span>
        </footer>
      </div>
    </div>
  );
}
