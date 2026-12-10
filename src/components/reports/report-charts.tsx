"use client";

import { useTranslations } from "next-intl";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";

import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { FailureKind, ReportDay, ReportErrorBudget, ReportOverview } from "@/lib/api/types";
import { budgetPercent } from "@/lib/reports";

import { TARGET_DASH } from "./report-parts";
import type { ReportFormat } from "./use-report-format";

/* Shared chrome: solid hairline grid, quiet axes, no animation (marks are there on first paint). */
const GRID = { vertical: false, stroke: "var(--border)" } as const;
const ACTIVE_DOT = { r: 4, strokeWidth: 2, stroke: "var(--background)" } as const;

function dateAxis(fmt: ReportFormat) {
  return {
    dataKey: "date",
    tickLine: false,
    axisLine: false,
    tickMargin: 8,
    minTickGap: 28,
    tickFormatter: (value: string) => fmt.day(value),
  } as const;
}

/** Lowest uptime worth showing: a little under the lowest value or target, so a dip reads as a dip. */
const UPTIME_STEPS = [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 25];

/**
 * Round ticks down from 100% that cover the lowest day and the target, in at
 * most four steps: 99.5 / 99.75 / 100 rather than 98.6 / 99.1 / 99.6.
 */
export function uptimeTicks(values: number[], target: number | null): number[] {
  const low = Math.min(...values, target ?? 100);
  // Leave a little room under the lowest point so it never sits on the axis.
  const span = Math.max(0.05, (100 - low) * 1.1);
  const step = UPTIME_STEPS.find((candidate) => span / candidate <= 4) ?? 25;
  const count = Math.ceil(span / step);

  return Array.from({ length: count + 1 }, (_, index) =>
    Math.max(0, Number((100 - step * (count - index)).toFixed(2))),
  );
}

export function UptimeChart({
  daily,
  target,
  maintenance,
  fmt,
}: {
  daily: ReportDay[];
  target: number | null;
  maintenance: ReportOverview["maintenance"];
  fmt: ReportFormat;
}) {
  const t = useTranslations("reports");
  const data = daily.map((day) => ({ date: day.date, uptime: day.uptime_percentage }));
  const values = data.map((day) => day.uptime).filter((value): value is number => value !== null);
  const ticks = uptimeTicks(values, target);
  const first = data[0]?.date;
  const last = data[data.length - 1]?.date;
  const config = { uptime: { label: t("kpi.uptime"), color: "var(--series-2)" } } satisfies ChartConfig;

  // Each window as the days it touches, clipped to the range.
  const windows = maintenance
    .map((window) => {
      const from = fmt.localDay(window.starts_at);
      const to = fmt.localDay(window.ends_at);
      return { id: window.id, from: from < first ? first : from, to: to > last ? last : to };
    })
    .filter((window) => first && last && window.from <= last && window.to >= first);

  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} accessibilityLayer>
        <CartesianGrid {...GRID} />
        {windows.map((window) =>
          window.from === window.to ? (
            <ReferenceLine
              key={window.id}
              x={window.from}
              stroke="var(--muted-foreground)"
              strokeOpacity={0.18}
              strokeWidth={10}
            />
          ) : (
            <ReferenceArea
              key={window.id}
              x1={window.from}
              x2={window.to}
              fill="var(--muted-foreground)"
              fillOpacity={0.12}
              strokeOpacity={0}
            />
          ),
        )}
        <XAxis {...dateAxis(fmt)} />
        <YAxis
          domain={[ticks[0], 100]}
          ticks={ticks}
          allowDataOverflow
          tickLine={false}
          axisLine={false}
          width={64}
          tickFormatter={(value: number) => fmt.uptime(value)}
        />
        {target !== null ? (
          // Brighter and heavier than the grid: a 99.9%+ target sits a few pixels under the 100% grid line.
          <ReferenceLine
            y={target}
            stroke="var(--foreground)"
            strokeOpacity={0.6}
            strokeWidth={1.5}
            strokeDasharray={TARGET_DASH}
            ifOverflow="extendDomain"
          />
        ) : null}
        <ChartTooltip
          cursor={{ stroke: "var(--border)" }}
          content={({ active, payload, label }) => (
            <ChartTooltipContent
              active={active}
              payload={payload as never}
              label={label}
              labelFormatter={(value) => fmt.longDay(String(value))}
              valueFormatter={(value) => fmt.uptime(Number(value))}
            />
          )}
        />
        <Area
          dataKey="uptime"
          type="linear"
          stroke="var(--color-uptime)"
          strokeWidth={2}
          fill="var(--color-uptime)"
          fillOpacity={0.2}
          // Shade from the line up to 100%: only lost uptime is coloured, a perfect day has none.
          baseValue={100}
          dot={
            data.length <= 2
              ? { r: 4, fill: "var(--color-uptime)", stroke: "var(--background)", strokeWidth: 2 }
              : false
          }
          activeDot={ACTIVE_DOT}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}

export const PERCENTILES = ["p50", "p95", "p99"] as const;

export const PERCENTILE_COLORS: Record<(typeof PERCENTILES)[number], string> = {
  p50: "var(--series-1)",
  p95: "var(--series-2)",
  p99: "var(--series-3)",
};

export function ResponseChart({ daily, fmt }: { daily: ReportDay[]; fmt: ReportFormat }) {
  const config = Object.fromEntries(
    PERCENTILES.map((key) => [key, { label: key, color: PERCENTILE_COLORS[key] }]),
  ) satisfies ChartConfig;

  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <LineChart data={daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} accessibilityLayer>
        <CartesianGrid {...GRID} />
        <XAxis {...dateAxis(fmt)} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={80}
          tickCount={4}
          tickFormatter={(value: number) => fmt.ms(value)}
        />
        <ChartTooltip
          cursor={{ stroke: "var(--border)" }}
          content={({ active, payload, label }) => (
            <ChartTooltipContent
              active={active}
              payload={payload as never}
              label={label}
              labelFormatter={(value) => fmt.longDay(String(value))}
              valueFormatter={(value) => fmt.ms(Number(value))}
            />
          )}
        />
        {PERCENTILES.map((key) => (
          <Line
            key={key}
            dataKey={key}
            type="linear"
            stroke={`var(--color-${key})`}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={
              daily.length <= 2
                ? { r: 4, fill: `var(--color-${key})`, stroke: "var(--background)", strokeWidth: 2 }
                : false
            }
            activeDot={ACTIVE_DOT}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ChartContainer>
  );
}

/** Stack order, bottom up, and the fixed categorical slot of each kind. */
export const FAILURE_KINDS: FailureKind[] = ["http_5xx", "http_4xx", "no_response", "other"];

export const FAILURE_COLORS: Record<FailureKind, string> = {
  http_5xx: "var(--cat-1)",
  http_4xx: "var(--cat-2)",
  no_response: "var(--cat-3)",
  other: "var(--cat-4)",
};

export function FailuresChart({ daily, fmt }: { daily: ReportDay[]; fmt: ReportFormat }) {
  const t = useTranslations("reports.failures.kinds");
  const data = daily.map((day) => ({ date: day.date, ...day.failures }));
  const config = Object.fromEntries(
    FAILURE_KINDS.map((kind) => [kind, { label: t(kind), color: FAILURE_COLORS[kind] }]),
  ) satisfies ChartConfig;

  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} accessibilityLayer>
        <CartesianGrid {...GRID} />
        <XAxis {...dateAxis(fmt)} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={48}
          allowDecimals={false}
          tickCount={4}
          tickFormatter={(value: number) => fmt.count(value)}
        />
        <ChartTooltip
          cursor={{ fill: "var(--muted)", fillOpacity: 0.6 }}
          content={({ active, payload, label }) => (
            <ChartTooltipContent
              active={active}
              payload={(payload ?? []).filter((item) => Number(item.value) > 0) as never}
              label={label}
              labelFormatter={(value) => fmt.longDay(String(value))}
              valueFormatter={(value) => fmt.count(Number(value))}
            />
          )}
        />
        {FAILURE_KINDS.map((kind) => (
          <Bar
            key={kind}
            dataKey={kind}
            stackId="failures"
            fill={`var(--color-${kind})`}
            // The surface color between stacked segments and neighbouring columns.
            stroke="var(--background)"
            strokeWidth={1}
            maxBarSize={24}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </ChartContainer>
  );
}

/**
 * What was left of one SLO's budget at the end of each day (percent of the
 * whole budget), against spending it evenly over the range.
 */
export function BudgetSpark({ budget, fmt }: { budget: ReportErrorBudget; fmt: ReportFormat }) {
  const t = useTranslations("reports.budgets");
  const days = budget.burn.length;
  const data = budget.burn.map((day, index) => ({
    date: day.date,
    remaining: budgetPercent(day.remaining_seconds, budget.allowed_seconds),
    even: 100 - ((index + 1) / days) * 100,
  }));
  const low = Math.min(0, ...data.map((day) => day.remaining));
  const config = {
    remaining: { label: t("remaining"), color: "var(--series-2)" },
    even: { label: t("even"), color: "var(--muted-foreground)" },
  } satisfies ChartConfig;

  return (
    <ChartContainer config={config} className="aspect-auto h-16 w-full">
      <LineChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
        <XAxis dataKey="date" hide />
        <YAxis hide domain={[Math.floor(low / 10) * 10, 100]} />
        <ReferenceLine y={0} stroke="var(--border)" />
        <ChartTooltip
          cursor={{ stroke: "var(--border)" }}
          content={({ active, payload, label }) => (
            <ChartTooltipContent
              active={active}
              payload={payload as never}
              label={label}
              labelFormatter={(value) => fmt.longDay(String(value))}
              valueFormatter={(value) => fmt.percent(Number(value), 0)}
            />
          )}
        />
        <Line
          dataKey="even"
          type="linear"
          stroke="var(--color-even)"
          strokeWidth={1}
          strokeDasharray="3 3"
          dot={false}
          activeDot={false}
          isAnimationActive={false}
        />
        <Line
          dataKey="remaining"
          type="linear"
          stroke="var(--color-remaining)"
          strokeWidth={2}
          strokeLinecap="round"
          dot={false}
          activeDot={ACTIVE_DOT}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  );
}
