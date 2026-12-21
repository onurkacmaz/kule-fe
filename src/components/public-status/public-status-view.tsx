import { CircleCheckIcon, CircleHelpIcon, OctagonAlertIcon, TriangleAlertIcon, WrenchIcon } from "lucide-react";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";

import { BrandMark } from "@/components/brand";
import { UptimeBars } from "@/components/monitors/uptime-bars";
import { LocaleSwitcher, ThemeSwitcher } from "@/components/preferences";
import { AutoRefresh } from "@/components/public-status/auto-refresh";
import { PublicIncident } from "@/components/public-status/public-incident";
import { PublicLocale, publicPageLocale } from "@/components/public-status/public-locale";
import { SubscribeForm } from "@/components/public-status/subscribe-form";
import type { PublicStatusPage } from "@/lib/api/types";
import { APP_NAME } from "@/lib/config";
import { appOrigin } from "@/lib/custom-domain";
import { isSelfHosted } from "@/lib/self-hosted";
import { formatUptime } from "@/lib/format";
import { cn } from "@/lib/utils";

const HISTORY_DAYS = 30;
const HEX_COLOR = /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i;

const overallStyles = {
  operational: { icon: CircleCheckIcon, tone: "border-up/30 bg-up/8", iconTone: "text-up" },
  maintenance: { icon: WrenchIcon, tone: "border-primary/20 bg-primary/5", iconTone: "text-primary" },
  degraded_performance: {
    icon: TriangleAlertIcon,
    tone: "border-degraded/40 bg-degraded/10",
    iconTone: "text-degraded",
  },
  partial_outage: { icon: TriangleAlertIcon, tone: "border-paused/40 bg-paused/10", iconTone: "text-paused" },
  major_outage: { icon: OctagonAlertIcon, tone: "border-down/30 bg-down/8", iconTone: "text-down" },
  unknown: { icon: CircleHelpIcon, tone: "bg-muted/50", iconTone: "text-muted-foreground" },
} as const;

const monitorTones = {
  operational: { dot: "bg-up", text: "text-up" },
  maintenance: { dot: "bg-primary", text: "text-foreground" },
  degraded: { dot: "bg-degraded", text: "text-foreground" },
  outage: { dot: "bg-down", text: "text-down" },
  unknown: { dot: "bg-pending", text: "text-muted-foreground" },
} as const;

export async function PublicStatusView({ page, historyHref }: { page: PublicStatusPage; historyHref?: string }) {
  const locale = await publicPageLocale(page.language);
  const t = await getTranslations({ locale, namespace: "publicStatus" });
  const format = await getFormatter({ locale });

  const accent =
    page.branding?.accent_color && HEX_COLOR.test(page.branding.accent_color) ? page.branding.accent_color : null;
  const logo = page.branding?.logo_url?.startsWith("https://") ? page.branding.logo_url : null;
  const overall = overallStyles[page.status] ?? overallStyles.unknown;
  // Monitors under their headings, in page order; the ungrouped ones form a group without a name.
  const groups: { name: string | null; monitors: PublicStatusPage["monitors"] }[] = [];
  for (const monitor of page.monitors) {
    const name = monitor.group ?? null;
    const last = groups.at(-1);
    if (last && last.name === name) last.monitors.push(monitor);
    else groups.push({ name, monitors: [monitor] });
  }
  const OverallIcon = overall.icon;

  return (
    <PublicLocale locale={locale}>
      <div
        className="min-h-dvh bg-muted/30"
        style={accent ? ({ "--brand": accent } as React.CSSProperties) : undefined}
      >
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

          {page.maintenances?.length ? (
            <section className="grid gap-3">
              <h2 className="text-base font-semibold tracking-tight">{t("maintenance.title")}</h2>
              {page.maintenances.map((maintenance) => (
                <article
                  key={`${maintenance.title}-${maintenance.starts_at}`}
                  className="grid gap-2 rounded-xl border bg-card px-5 py-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-medium">{maintenance.title}</h3>
                    <span className="text-xs font-medium text-muted-foreground">
                      {t(`maintenance.${maintenance.status}`)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {format.dateTimeRange(new Date(maintenance.starts_at), new Date(maintenance.ends_at), {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: page.timezone,
                    })}
                  </p>
                  {maintenance.description ? (
                    <p className="text-sm whitespace-pre-line">{maintenance.description}</p>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    {t("maintenance.affects", { monitors: maintenance.monitors.join(", ") })}
                  </p>
                </article>
              ))}
            </section>
          ) : null}

          {page.monitors.length > 0 ? (
            <div className="grid gap-4">
              {groups.map((group) => (
                <section key={group.name ?? ""} className="grid gap-2">
                  {group.name ? <h2 className="text-sm font-semibold text-muted-foreground">{group.name}</h2> : null}
                  <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
                    <ul className="divide-y">
                      {group.monitors.map((monitor) => {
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
                  </div>
                </section>
              ))}
            </div>
          ) : null}

          {page.subscriptions_enabled ? (
            // Absolute: a customer's domain serves the status page only, not the app's legal pages.
            <SubscribeForm slug={page.slug} privacyHref={isSelfHosted() ? undefined : `${appOrigin() ?? ""}/privacy`} />
          ) : null}

          <section className="grid gap-3">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold tracking-tight">{t("incidents")}</h2>
              <Link
                href={historyHref ?? `/status/${page.slug}/history`}
                className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                {t("history.link")}
              </Link>
            </div>
            {page.incidents.length === 0 ? (
              <p className="rounded-xl border bg-card px-5 py-4 text-sm text-muted-foreground shadow-xs">
                {t("noIncidents")}
              </p>
            ) : (
              <div className="grid gap-3">
                {page.incidents.map((incident) => (
                  <PublicIncident
                    key={`${incident.monitor}-${incident.started_at}`}
                    incident={incident}
                    timeZone={page.timezone}
                    locale={locale}
                  />
                ))}
              </div>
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
    </PublicLocale>
  );
}
