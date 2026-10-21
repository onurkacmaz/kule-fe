"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";

import { formatDuration } from "@/lib/format";

/** Formats a number of seconds as a compact duration: "45s", "12m", "3h 20m", "2d 4h". */
export function useDuration() {
  const t = useTranslations("common.time");

  return useCallback((totalSeconds: number) => formatDuration(totalSeconds, t), [t]);
}

/** "every 5 minutes", "every 30 seconds", "every day". */
export function useInterval() {
  const t = useTranslations("monitors.interval");

  return useCallback(
    (seconds: number) => {
      if (seconds % 86400 === 0) return t("days", { count: seconds / 86400 });
      if (seconds % 3600 === 0) return t("hours", { count: seconds / 3600 });
      if (seconds % 60 === 0) return t("minutes", { count: seconds / 60 });
      return t("seconds", { count: seconds });
    },
    [t],
  );
}
