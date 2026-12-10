"use client";

import { useTranslations } from "next-intl";

import { Skeleton } from "@/components/ui/skeleton";

import { useDashboardReport } from "./use-dashboard-report";

const WIDTH = 120;
const HEIGHT = 24;

/** Points of a line through the values, scaled to the box; nulls count as zero. */
export function sparkPath(values: (number | null)[], width = WIDTH, height = HEIGHT): string {
  if (values.length === 0) return "";

  const max = Math.max(1, ...values.map((value) => value ?? 0));
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  // One pixel of room top and bottom so the 1.5px stroke is never shaved.
  const y = (value: number | null) => 1.5 + (height - 3) * (1 - (value ?? 0) / max);

  return values
    .map((value, index) => `${index === 0 ? "M" : "L"}${(index * step).toFixed(2)},${y(value).toFixed(2)}`)
    .join(" ");
}

/**
 * The last 30 days of one daily figure under a stat: a line for checks, a
 * column per day for incidents. A picture of the trend; the numbers are on
 * the reports page.
 */
export function DashboardSpark({ metric }: { metric: "checks" | "incidents" }) {
  const t = useTranslations("dashboard.spark");
  const { report } = useDashboardReport();
  const daily = report.data?.daily;

  if (!daily) {
    return report.isError ? null : <Skeleton className="h-6 w-full" />;
  }

  // Today is still filling up: its count would read as a sudden drop at the end of the line.
  const days = metric === "checks" ? daily.slice(0, -1) : daily;
  const values = days.map((day) => day[metric]);
  const label = t(metric);

  if (metric === "checks") {
    return (
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="h-6 w-full overflow-visible"
        role="img"
        aria-label={label}
      >
        <title>{label}</title>
        <path
          d={sparkPath(values)}
          fill="none"
          stroke="var(--series-2)"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  }

  const max = Math.max(1, ...values);
  const slot = WIDTH / values.length;
  const bar = Math.max(1, slot * 0.6);

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      className="h-6 w-full"
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      {values.map((value, index) => {
        // A day without incidents is a quiet baseline tick, so the strip still reads as 30 days.
        const height = value > 0 ? Math.max(3, (value / max) * HEIGHT) : 1;

        return (
          <rect
            key={days[index].date}
            x={index * slot + (slot - bar) / 2}
            y={HEIGHT - height}
            width={bar}
            height={height}
            fill={value > 0 ? "var(--down)" : "var(--border)"}
          />
        );
      })}
    </svg>
  );
}
