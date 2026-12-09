"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";

import { useDuration } from "@/hooks/use-duration";
import { formatMs, formatUptime } from "@/lib/format";

/** The formatters every part of the reports page shares, in the reader's locale. */
export function useReportFormat(timeZone: string) {
  const format = useFormatter();
  const locale = useLocale();
  const duration = useDuration();
  const t = useTranslations("reports.kpi");

  return useMemo(() => {
    // Noon UTC of the calendar day: the same day in every time zone.
    const asDate = (day: string) => new Date(`${day}T12:00:00Z`);

    return {
      locale,
      uptime: (value: number | null | undefined) => formatUptime(value, locale),
      ms: (value: number | null | undefined) => formatMs(value, locale),
      duration: (seconds: number | null | undefined) =>
        seconds === null || seconds === undefined ? "—" : duration(seconds),
      count: (value: number) => format.number(value),
      percent: (value: number | null | undefined, digits = 1) =>
        value === null || value === undefined
          ? "—"
          : format.number(value / 100, { style: "percent", maximumFractionDigits: digits }),
      day: (day: string) => format.dateTime(asDate(day), { day: "numeric", month: "short", timeZone: "UTC" }),
      longDay: (day: string) => format.dateTime(asDate(day), { dateStyle: "medium", timeZone: "UTC" }),
      /** The calendar day of an instant in the organization's time zone. */
      localDay: (instant: string) =>
        new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(
          new Date(instant),
        ),
      /** A signed change: "+0.02 pts", "−3", "+12m". */
      signed: (value: number, kind: "points" | "count" | "duration" | "ms") => {
        const sign = value > 0 ? "+" : value < 0 ? "−" : "";
        const size = Math.abs(value);

        switch (kind) {
          case "points":
            return t("points", {
              value: `${sign}${format.number(size, { maximumFractionDigits: size < 0.1 ? 3 : 2 })}`,
            });
          case "duration":
            return `${sign}${duration(Math.round(size))}`;
          case "ms":
            return `${sign}${formatMs(size, locale)}`;
          default:
            return `${sign}${format.number(size)}`;
        }
      },
    };
  }, [duration, format, locale, t, timeZone]);
}

export type ReportFormat = ReturnType<typeof useReportFormat>;
