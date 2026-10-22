import { BellRingIcon, MailIcon, WebhookIcon } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";

import { cn } from "@/lib/utils";

const DAYS = 30;

/** A fixed strip of daily bars: up, except for the degraded and down days given. */
export function sampleDays(degraded: number[] = [], down: number[] = [], days = DAYS): string[] {
  return Array.from({ length: days }, (_, day) =>
    down.includes(day) ? "bg-down" : degraded.includes(day) ? "bg-paused" : "bg-up",
  );
}

export function SampleBars({ days, className }: { days: string[]; className?: string }) {
  return (
    <div className={cn("flex h-6 items-stretch gap-px", className)} aria-hidden="true">
      {days.map((tone, index) => (
        <span key={index} className={cn("flex-1 rounded-[2px]", tone)} />
      ))}
    </div>
  );
}

const MONITORS = [
  { key: "site", url: "acme.com", up: true, uptime: 99.98, response: 182, days: sampleDays([11]) },
  { key: "api", url: "api.acme.com/health", up: true, uptime: 100, response: 94, days: sampleDays() },
  { key: "checkout", url: "acme.com/checkout", up: false, uptime: 99.41, response: null, days: sampleDays([4], [29]) },
  { key: "backup", url: "heartbeat", up: true, uptime: 100, response: null, days: sampleDays([18]) },
] as const;

/** A static picture of the dashboard for the landing page; none of it is live data. */
export async function ProductPreview() {
  const t = await getTranslations("marketing.preview");
  const format = await getFormatter();

  return (
    <figure aria-label={t("label")} className="relative">
      <div className="overflow-hidden rounded-xl border bg-card shadow-2xl shadow-foreground/5">
        <div className="flex items-center gap-1.5 border-b bg-muted/40 px-4 py-3" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
        </div>
        <div className="flex items-center justify-between gap-4 px-4 pt-4 pb-3 sm:px-6">
          <p className="font-semibold tracking-tight">{t("title")}</p>
          <p className="text-xs text-muted-foreground">{t("summary")}</p>
        </div>
        <div
          className="hidden grid-cols-[minmax(0,14rem)_1fr_4.5rem_4.5rem] gap-x-6 border-t px-6 py-2 text-xs text-muted-foreground md:grid"
          aria-hidden="true"
        >
          <span />
          <span />
          <span className="text-right">{t("uptime")}</span>
          <span className="text-right">{t("response")}</span>
        </div>
        <ul className="divide-y border-t">
          {MONITORS.map((monitor) => (
            <li
              key={monitor.key}
              className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6 md:grid-cols-[minmax(0,14rem)_1fr_4.5rem_4.5rem]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="relative flex size-2.5 shrink-0">
                  {monitor.up ? null : (
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-down opacity-75" />
                  )}
                  <span
                    className={cn("relative inline-flex size-2.5 rounded-full", monitor.up ? "bg-up" : "bg-down")}
                  />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{t(`monitors.${monitor.key}`)}</p>
                  <p className="truncate font-mono text-xs text-muted-foreground">{monitor.url}</p>
                </div>
              </div>
              <SampleBars days={[...monitor.days]} className="hidden md:flex" />
              <div className="text-right text-sm tabular-nums">
                <span className="sr-only">{t("uptime")}: </span>
                {format.number(monitor.uptime / 100, { style: "percent", maximumFractionDigits: 2 })}
              </div>
              <div className="hidden text-right text-sm text-muted-foreground tabular-nums md:block">
                {monitor.key === "backup" ? (
                  t("lastPingValue")
                ) : monitor.response === null ? (
                  <span className="font-medium text-down">{t("down")}</span>
                ) : (
                  `${monitor.response} ms`
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mx-4 -mt-3 grid gap-2 rounded-xl border bg-popover p-4 shadow-xl sm:mx-auto sm:max-w-sm md:mr-6 md:ml-auto md:w-80 md:max-w-none">
        <div className="flex items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-down/10 text-down">
            <BellRingIcon className="size-4" aria-hidden="true" />
          </span>
          <div className="grid min-w-0 gap-1">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-semibold">{t("incident.title")}</p>
              <p className="shrink-0 text-xs text-muted-foreground">{t("incident.time")}</p>
            </div>
            <p className="text-xs text-pretty text-muted-foreground">{t("incident.body")}</p>
          </div>
        </div>
        <p className="flex items-center gap-2 border-t pt-2 text-xs text-muted-foreground">
          <MailIcon className="size-3.5" aria-hidden="true" />
          <WebhookIcon className="size-3.5" aria-hidden="true" />
          {t("incident.notified")}
        </p>
      </div>
    </figure>
  );
}
