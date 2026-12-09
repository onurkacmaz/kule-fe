"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Fragment, useMemo, useState } from "react";

import { heatLevel } from "@/lib/reports";
import { cn } from "@/lib/utils";

import { EmptyLine, ReportCard } from "./report-parts";

/** One hue, light to strong: the blue ramp's strongest step mixed into the empty cell. */
const LEVELS = ["", "25%", "50%", "75%", "100%"];

function levelColor(level: number): string | undefined {
  return level === 0 ? undefined : `color-mix(in oklab, var(--series-3) ${LEVELS[level]}, var(--muted))`;
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

/** Incidents by weekday and hour: when trouble tends to start (deploys, nightly jobs, peaks). */
export function IncidentHeatmap({ grid, timeZone }: { grid: number[][]; timeZone: string }) {
  const t = useTranslations("reports.heatmap");
  const tt = useTranslations("reports.table");
  const format = useFormatter();
  const [active, setActive] = useState<{ day: number; hour: number } | null>(null);

  // 2024-01-01 was a Monday: seven days from it name the weekdays, Monday first.
  const weekdays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => ({
        short: format.dateTime(new Date(Date.UTC(2024, 0, 1 + index, 12)), { weekday: "short", timeZone: "UTC" }),
        long: format.dateTime(new Date(Date.UTC(2024, 0, 1 + index, 12)), { weekday: "long", timeZone: "UTC" }),
      })),
    [format],
  );
  const hourLabel = (hour: number) => `${String(hour).padStart(2, "0")}:00`;
  const max = Math.max(0, ...grid.flat());
  const cellText = (day: number, hour: number) =>
    t("cell", { day: weekdays[day].long, hour: hourLabel(hour), count: grid[day]?.[hour] ?? 0 });

  const busiest = grid
    .flatMap((hours, day) => hours.map((count, hour) => ({ day, hour, count })))
    .filter((cell) => cell.count > 0)
    .sort((a, b) => b.count - a.count || a.day - b.day || a.hour - b.hour);

  return (
    <ReportCard
      title={t("title")}
      description={t("description", { timezone: timeZone })}
      table={{
        columns: [tt("when"), tt("incidents")],
        numeric: true,
        rows: busiest.map((cell) => [
          `${weekdays[cell.day].long} ${hourLabel(cell.hour)}`,
          { value: cell.count, share: cell.count / max },
        ]),
      }}
    >
      {max === 0 ? (
        <EmptyLine>{t("none")}</EmptyLine>
      ) : (
        <>
          <div className="overflow-x-auto pb-1">
            <div
              className="grid grid-cols-[2rem_repeat(24,minmax(0,1fr))] gap-[2px] sm:grid-cols-[2.5rem_repeat(24,minmax(0,1fr))]"
              onMouseLeave={() => setActive(null)}
              role="img"
              aria-label={busiest
                .slice(0, 5)
                .map((cell) => cellText(cell.day, cell.hour))
                .join(", ")}
            >
              <span aria-hidden />
              {HOURS.map((hour) => (
                <span
                  key={hour}
                  className="pb-1 text-center text-[10px] leading-none whitespace-nowrap text-muted-foreground tabular-nums"
                  aria-hidden
                >
                  {hour % 3 === 0 ? String(hour).padStart(2, "0") : ""}
                </span>
              ))}
              {weekdays.map((weekday, day) => (
                <Fragment key={weekday.short}>
                  <span className="flex items-center text-xs text-muted-foreground" aria-hidden>
                    {weekday.short}
                  </span>
                  {HOURS.map((hour) => {
                    const count = grid[day]?.[hour] ?? 0;
                    const isActive = active?.day === day && active.hour === hour;

                    return (
                      <span
                        key={hour}
                        aria-hidden
                        onMouseEnter={() => setActive({ day, hour })}
                        className={cn(
                          "aspect-square rounded-[2px] bg-muted",
                          isActive && "outline-2 outline-offset-1 outline-foreground",
                        )}
                        style={{ backgroundColor: levelColor(heatLevel(count, max)) }}
                      />
                    );
                  })}
                </Fragment>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <p aria-live="polite" className={cn("tabular-nums", active && "text-foreground")}>
              {active ? cellText(active.day, active.hour) : t("hint")}
            </p>
            <div className="flex items-center gap-1.5" aria-hidden>
              <span>{t("fewer")}</span>
              {[0, 1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className="size-3 rounded-[2px] bg-muted"
                  style={{ backgroundColor: levelColor(level) }}
                />
              ))}
              <span>{t("more")}</span>
            </div>
          </div>
        </>
      )}
    </ReportCard>
  );
}
