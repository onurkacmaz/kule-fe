"use client";

import { useFormatter, useNow, useTranslations } from "next-intl";

/** "3 minutes ago", refreshed every 30 seconds; the exact time is in the tooltip. */
export function RelativeTime({ value, className }: { value: string | null | undefined; className?: string }) {
  const format = useFormatter();
  const now = useNow({ updateInterval: 30_000 });
  const t = useTranslations("common.time");

  if (!value) {
    return <span className={className}>{t("never")}</span>;
  }

  const date = new Date(value);
  const seconds = Math.abs(now.getTime() - date.getTime()) / 1000;

  return (
    <time
      dateTime={value}
      title={format.dateTime(date, { dateStyle: "medium", timeStyle: "medium" })}
      className={className}
    >
      {seconds < 45 ? t("justNow") : format.relativeTime(date, now)}
    </time>
  );
}
