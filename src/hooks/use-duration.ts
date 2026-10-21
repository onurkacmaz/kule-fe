"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";

/** Formats a number of seconds as a compact duration: "45s", "12m", "3h 20m", "2d 4h". */
export function useDuration() {
  const t = useTranslations("common.time");

  return useCallback(
    (totalSeconds: number) => {
      const seconds = Math.max(0, Math.round(totalSeconds));

      if (seconds < 60) {
        return t("shortSeconds", { count: seconds });
      }

      const minutes = Math.floor(seconds / 60);

      if (minutes < 60) {
        return t("shortMinutes", { count: minutes });
      }

      const hours = Math.floor(minutes / 60);

      if (hours < 24) {
        const rest = minutes % 60;
        return rest ? `${t("shortHours", { count: hours })} ${t("shortMinutes", { count: rest })}` : t("shortHours", { count: hours });
      }

      const days = Math.floor(hours / 24);
      const rest = hours % 24;

      return rest ? `${t("shortDays", { count: days })} ${t("shortHours", { count: rest })}` : t("shortDays", { count: days });
    },
    [t],
  );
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
