"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";

import { QueryError } from "@/components/query-error";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { MonitorPerformance } from "@/lib/api/types";
import { formatMs } from "@/lib/format";
import { useMonitoringUsage, useMonitorPerformance } from "@/lib/queries";

const PERIODS = ["24h", "7d", "30d"] as const;
const ALL = "all";

/** Response time percentiles of a monitor's successful checks, overall or for one region. */
export function PerformanceCard({ monitorId, timeZone }: { monitorId: string; timeZone: string }) {
  const t = useTranslations("monitors.detail.performance");
  const format = useFormatter();
  const locale = useLocale();
  const [period, setPeriod] = useState<MonitorPerformance["period"]>("24h");
  const [region, setRegion] = useState(ALL);
  const performance = useMonitorPerformance(monitorId, period);
  const regionNames = new Map((useMonitoringUsage().data?.regions ?? []).map((item) => [item.id, item.name]));

  const config = {
    p50: { label: "p50", color: "var(--series-1)" },
    p95: { label: "p95", color: "var(--series-2)" },
    p99: { label: "p99", color: "var(--series-3)" },
  } satisfies ChartConfig;

  const data = performance.data?.buckets.map((bucket) => {
    const stats = region === ALL ? bucket : (bucket.regions[region] ?? { p50: null, p95: null, p99: null });
    return { starts_at: bucket.starts_at, p50: stats.p50, p95: stats.p95, p99: stats.p99 };
  });
  const tick = (value: string) =>
    format.dateTime(
      new Date(value),
      period === "24h" ? { timeStyle: "short", timeZone } : { month: "short", day: "numeric", timeZone },
    );
  const summary = performance.data?.summary;

  return (
    <Card className="gap-4">
      <CardHeader className="max-sm:has-data-[slot=card-action]:grid-cols-1">
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>
          {summary && summary.checks > 0
            ? t("summary", {
                p50: formatMs(summary.p50, locale),
                p95: formatMs(summary.p95, locale),
                p99: formatMs(summary.p99, locale),
              })
            : t("description")}
        </CardDescription>
        <CardAction className="flex flex-wrap items-center gap-2 max-sm:col-start-1 max-sm:row-span-1 max-sm:row-start-3 max-sm:mt-3 max-sm:justify-self-start">
          {performance.data && performance.data.regions.length > 1 ? (
            <Select value={region} onValueChange={setRegion}>
              <SelectTrigger size="sm" aria-label={t("region")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t("allRegions")}</SelectItem>
                {performance.data.regions.map((id) => (
                  <SelectItem key={id} value={id}>
                    {regionNames.get(id) ?? id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          <Tabs value={period} onValueChange={(value) => setPeriod(value as MonitorPerformance["period"])}>
            <TabsList>
              {PERIODS.map((item) => (
                <TabsTrigger key={item} value={item}>
                  {t(`periods.${item}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </CardAction>
      </CardHeader>
      <CardContent>
        {performance.isError ? (
          <QueryError error={performance.error} onRetry={() => performance.refetch()} />
        ) : !data ? (
          <Skeleton className="h-56" />
        ) : summary?.checks === 0 ? (
          <p className="flex h-56 items-center justify-center text-sm text-muted-foreground">{t("empty")}</p>
        ) : (
          <ChartContainer config={config} className="aspect-auto h-56 w-full">
            <LineChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="starts_at"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={32}
                tickFormatter={tick}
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
                    labelFormatter={(value) =>
                      format.dateTime(new Date(String(value)), { dateStyle: "medium", timeStyle: "short", timeZone })
                    }
                    valueFormatter={(value) => formatMs(Number(value), locale)}
                  />
                )}
              />
              {(["p50", "p95", "p99"] as const).map((key) => (
                <Line
                  key={key}
                  dataKey={key}
                  type="monotone"
                  stroke={`var(--color-${key})`}
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ChartContainer>
        )}
        {data && summary?.checks !== 0 ? (
          // Three series in steps of one tone, so the key names them: color is never the only cue.
          <ul className="mt-3 flex gap-4 text-xs text-muted-foreground" aria-hidden="true">
            {(["p50", "p95", "p99"] as const).map((key) => (
              <li key={key} className="flex items-center gap-1.5">
                <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: config[key].color }} />
                {config[key].label}
              </li>
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}
