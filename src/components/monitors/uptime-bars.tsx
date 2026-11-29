"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";

import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatUptime } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface UptimeBarDay {
  date: string;
  uptime_percentage: number | null;
  checks?: number;
  failed?: number;
}

/** Color of a day by its availability. */
export function uptimeTone(value: number | null): string {
  if (value === null) return "bg-muted";
  if (value >= 99.9) return "bg-up";
  if (value >= 98) return "bg-up/60";
  if (value >= 95) return "bg-paused";
  return "bg-down";
}

/**
 * The same scale for the app, where a healthy day is quiet so that only the
 * days with trouble draw the eye, as on the landing page's tower. Public status
 * pages keep the green their visitors expect.
 */
export function quietUptimeTone(value: number | null): string {
  if (value === null) return "bg-muted";
  // Keep the quiet day visible: this neutral step still clears 3:1 on both themes.
  if (value >= 99.9) return "bg-foreground/45";
  if (value >= 98) return "bg-degraded";
  if (value >= 95) return "bg-paused";
  return "bg-down";
}

/**
 * One bar per day. Days are listed oldest first; missing days are padded so the
 * strip always has `days` bars.
 */
export function UptimeBars({
  days,
  count = 30,
  className,
  barClassName,
  timeZone,
  quiet = false,
}: {
  days: UptimeBarDay[];
  count?: number;
  className?: string;
  barClassName?: string;
  timeZone?: string;
  /** Healthy days in a neutral tone instead of green; see quietUptimeTone. */
  quiet?: boolean;
}) {
  const tone = quiet ? quietUptimeTone : uptimeTone;
  const t = useTranslations("monitors.day");
  const format = useFormatter();
  const locale = useLocale();
  const padded: (UptimeBarDay | null)[] = [
    ...Array.from({ length: Math.max(0, count - days.length) }, () => null),
    ...days.slice(-count),
  ];

  return (
    <div className={cn("flex h-6 items-stretch gap-px", className)} role="list">
      {padded.map((day, index) =>
        day ? (
          <Tooltip key={day.date}>
            <TooltipTrigger asChild>
              <span
                role="listitem"
                tabIndex={-1}
                aria-label={`${day.date}: ${day.uptime_percentage === null ? t("noData") : formatUptime(day.uptime_percentage, locale)}`}
                className={cn(
                  "min-w-0 flex-1 rounded-[2px] transition-opacity hover:opacity-80",
                  tone(day.uptime_percentage),
                  barClassName,
                )}
              />
            </TooltipTrigger>
            <TooltipContent side="top" className="grid gap-0.5 text-left">
              <span className="font-medium">
                {format.dateTime(new Date(`${day.date}T12:00:00Z`), {
                  dateStyle: "medium",
                  timeZone: timeZone ?? "UTC",
                })}
              </span>
              <span>
                {day.uptime_percentage === null
                  ? t("noData")
                  : t("uptime", { value: formatUptime(day.uptime_percentage, locale) })}
              </span>
              {day.checks !== undefined && day.checks > 0 ? (
                <span className="opacity-80">{t("checks", { count: day.checks, failed: day.failed ?? 0 })}</span>
              ) : null}
            </TooltipContent>
          </Tooltip>
        ) : (
          <span
            key={`empty-${index}`}
            role="listitem"
            className={cn("min-w-0 flex-1 rounded-[2px] bg-muted", barClassName)}
          />
        ),
      )}
    </div>
  );
}

export function UptimeBarsSkeleton({ className }: { className?: string }) {
  return <Skeleton className={cn("h-6 w-full", className)} />;
}
