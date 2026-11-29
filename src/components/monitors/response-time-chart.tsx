"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { UptimeDay } from "@/lib/api/types";
import { formatMs } from "@/lib/format";

export function ResponseTimeChart({ days, timeZone }: { days: UptimeDay[]; timeZone: string }) {
  const t = useTranslations("monitors.detail");
  const format = useFormatter();
  const locale = useLocale();

  const config = {
    avg_response_time_ms: { label: t("responseTime"), color: "var(--series-2)" },
  } satisfies ChartConfig;

  const data = days.map((day) => ({ date: day.date, avg_response_time_ms: day.avg_response_time_ms }));
  const dateLabel = (value: string) =>
    format.dateTime(new Date(`${value}T12:00:00Z`), { month: "short", day: "numeric", timeZone });

  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <AreaChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
        <defs>
          <linearGradient id="response-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-avg_response_time_ms)" stopOpacity={0.12} />
            <stop offset="100%" stopColor="var(--color-avg_response_time_ms)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={24}
          tickFormatter={dateLabel}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={68}
          tickFormatter={(value: number) => formatMs(value, locale)}
        />
        <ChartTooltip
          cursor={false}
          content={({ active, payload, label }) => (
            <ChartTooltipContent
              active={active}
              payload={payload as never}
              label={label}
              labelFormatter={(value) => dateLabel(String(value))}
              valueFormatter={(value) => formatMs(Number(value), locale)}
            />
          )}
        />
        <Area
          dataKey="avg_response_time_ms"
          type="monotone"
          stroke="var(--color-avg_response_time_ms)"
          strokeWidth={2}
          fill="url(#response-fill)"
          connectNulls
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}
