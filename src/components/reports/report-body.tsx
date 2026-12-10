"use client";

import { useTranslations } from "next-intl";

import { uptimeTone } from "@/components/monitors/uptime-bars";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { ReportOverview, ReportTotals } from "@/lib/api/types";
import { addDays, trendOf } from "@/lib/reports";
import { cn } from "@/lib/utils";

import { ErrorBudgets } from "./error-budgets";
import { IncidentHeatmap } from "./incident-heatmap";
import { MonitorReportTable } from "./monitor-report-table";
import {
  FAILURE_COLORS,
  FAILURE_KINDS,
  FailuresChart,
  PERCENTILE_COLORS,
  PERCENTILES,
  ResponseChart,
  UptimeChart,
} from "./report-charts";
import { Delta, EmptyLine, Legend, LegendItem, RankedBars, ReportCard, StatTile, TableTwin } from "./report-parts";
import type { ReportFormat } from "./use-report-format";

/** Whose report it is: the whole organization, or one monitor (no ranking of monitors then). */
export type ReportScope = "organization" | "monitor";

/** Every card of a report, laid out so that no row is left with an empty slot. */
export function ReportBody({
  data,
  fmt,
  scope = "organization",
  stale = false,
  busy = false,
}: {
  data: ReportOverview;
  fmt: ReportFormat;
  scope?: ReportScope;
  /** Showing the last figures while new ones load. */
  stale?: boolean;
  busy?: boolean;
}) {
  const single = scope === "monitor";
  const hasRegions = data.regions.length > 0;

  return (
    <div className={cn("grid gap-6 transition-opacity duration-200", stale && "opacity-60")} aria-busy={busy}>
      <Overview data={data} fmt={fmt} scope={scope} />

      <div className="grid gap-6 lg:grid-cols-2">
        <ResponseCard data={data} fmt={fmt} />
        <FailuresCard data={data} fmt={fmt} />
      </div>

      {/* A monitor without an SLO has no budget to show: no card telling it to set one. */}
      {!single || data.error_budgets.length > 0 ? <ErrorBudgets budgets={data.error_budgets} fmt={fmt} /> : null}

      {single && !hasRegions ? (
        <>
          <IncidentHeatmap grid={data.heatmap} timeZone={data.range.timezone} />
          <div className="grid gap-6 md:grid-cols-2">
            <CausesCard data={data} fmt={fmt} />
            <RespondersCard data={data} fmt={fmt} />
          </div>
        </>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <IncidentHeatmap grid={data.heatmap} timeZone={data.range.timezone} />
            <CausesCard data={data} fmt={fmt} />
          </div>
          <div className={cn("grid gap-6 md:grid-cols-2", !single && hasRegions && "xl:grid-cols-3")}>
            {single ? null : <NoisiestCard data={data} fmt={fmt} />}
            <RespondersCard data={data} fmt={fmt} />
            {hasRegions ? <RegionsCard data={data} fmt={fmt} /> : null}
          </div>
        </>
      )}

      {single ? null : (
        <MonitorReportTable
          rows={data.monitors}
          dates={data.daily.map((day) => day.date)}
          timeZone={data.range.timezone}
          fmt={fmt}
        />
      )}
    </div>
  );
}

/** The first day the plan's retention still has checks for, when the range starts before it. */
export function retentionCut(data: ReportOverview, today: string): string | null {
  const days = data.range.retention_days;
  if (days === null) return null;
  const first = addDays(today, -(days - 1));
  return first > data.range.from ? first : null;
}

type Kind = "points" | "count" | "duration" | "ms";

/** A total's change against the previous period, read with whether higher is better. */
export function TotalDelta({
  data,
  fmt,
  metric,
  kind,
  higherIsBetter,
}: {
  data: ReportOverview;
  fmt: ReportFormat;
  metric: keyof ReportTotals;
  kind: Kind;
  higherIsBetter: boolean;
}) {
  const t = useTranslations("reports.kpi");
  const current = data.totals[metric];
  const before = data.previous_totals?.[metric] ?? null;
  const trend = trendOf(current, before, higherIsBetter);
  const text = trend === null || current === null || before === null ? null : fmt.signed(current - before, kind);
  const against = data.previous
    ? t("against", { from: fmt.longDay(data.previous.from), to: fmt.longDay(data.previous.to) })
    : undefined;

  return <Delta text={text} trend={trend} against={against} />;
}

/** The headline: uptime as the one hero figure beside its daily line, then the other figures. */
function Overview({ data, fmt, scope }: { data: ReportOverview; fmt: ReportFormat; scope: ReportScope }) {
  const t = useTranslations("reports");
  const delta = (metric: keyof ReportTotals, kind: Kind, higherIsBetter: boolean) => (
    <TotalDelta data={data} fmt={fmt} metric={metric} kind={kind} higherIsBetter={higherIsBetter} />
  );
  const totals = data.totals;
  const targets = [...new Set(data.monitors.map((row) => row.slo_target).filter((value) => value !== null))];
  const target = targets.length === 1 ? targets[0] : null;

  return (
    <Card className="break-inside-avoid gap-0 overflow-hidden py-0">
      <div className="grid lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
        <div className="grid content-start gap-2 p-6 max-lg:pb-2 lg:border-r">
          <p className="text-sm text-muted-foreground">{t("kpi.uptime")}</p>
          <p className="text-5xl font-semibold tracking-[-0.035em]">{fmt.uptime(totals.uptime_percentage)}</p>
          {delta("uptime_percentage", "points", true)}
          <p className="mt-2 text-sm text-muted-foreground">
            {scope === "monitor"
              ? t("kpi.checks", { checks: totals.checks })
              : t("kpi.scope", { monitors: totals.monitors, checks: totals.checks })}
          </p>
          {data.previous ? (
            <p className="text-xs text-muted-foreground">
              {t("kpi.against", { from: fmt.longDay(data.previous.from), to: fmt.longDay(data.previous.to) })}
            </p>
          ) : null}
        </div>
        <div className="grid min-w-0 content-start gap-3 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 className="leading-none font-semibold">{t("uptime.title")}</h2>
            <Legend>
              {target !== null ? (
                <LegendItem color="color-mix(in oklab, var(--foreground) 60%, transparent)" shape="dashed">
                  {t("uptime.target", { target })}
                </LegendItem>
              ) : null}
              {data.maintenance.length > 0 ? (
                <LegendItem color="color-mix(in oklab, var(--muted-foreground) 30%, transparent)">
                  {t("uptime.maintenance")}
                </LegendItem>
              ) : null}
            </Legend>
          </div>
          {data.daily.some((day) => day.uptime_percentage !== null) ? (
            <UptimeChart daily={data.daily} target={target} maintenance={data.maintenance} fmt={fmt} />
          ) : (
            <EmptyLine>{t("uptime.noData")}</EmptyLine>
          )}
          <TableTwin
            title={t("uptime.title")}
            description={t("uptime.description")}
            table={{
              columns: [t("table.date"), t("table.uptime"), t("table.incidents"), t("table.downtime")],
              numeric: true,
              rows: data.daily.map((day) => [
                fmt.longDay(day.date),
                {
                  value: fmt.uptime(day.uptime_percentage),
                  tone: uptimeTone(day.uptime_percentage),
                  muted: day.uptime_percentage === null,
                },
                { value: fmt.count(day.incidents), muted: day.incidents === 0 },
                { value: fmt.duration(day.downtime_seconds), muted: day.downtime_seconds === 0 },
              ]),
              footer: [
                t("table.total"),
                { value: fmt.uptime(totals.uptime_percentage), tone: uptimeTone(totals.uptime_percentage) },
                fmt.count(totals.incidents),
                fmt.duration(totals.downtime_seconds),
              ],
            }}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-px border-t bg-border sm:grid-cols-3 xl:grid-cols-6">
        <StatTile
          label={t("kpi.incidents")}
          value={fmt.count(totals.incidents)}
          delta={delta("incidents", "count", false)}
        />
        <StatTile
          label={t("kpi.downtime")}
          value={fmt.duration(totals.downtime_seconds)}
          delta={delta("downtime_seconds", "duration", false)}
        />
        <StatTile
          label={t("kpi.mtta")}
          value={fmt.duration(totals.mtta_seconds)}
          delta={delta("mtta_seconds", "duration", false)}
        />
        <StatTile
          label={t("kpi.mttr")}
          value={fmt.duration(totals.mttr_seconds)}
          delta={delta("mttr_seconds", "duration", false)}
        />
        <StatTile label={t("kpi.p95")} value={fmt.ms(totals.p95_ms)} delta={delta("p95_ms", "ms", false)} />
        <StatTile
          label={t("kpi.acknowledged")}
          value={fmt.percent(totals.acknowledged_percentage)}
          delta={delta("acknowledged_percentage", "points", true)}
        />
      </div>
    </Card>
  );
}

function ResponseCard({ data, fmt }: { data: ReportOverview; fmt: ReportFormat }) {
  const t = useTranslations("reports");
  const hasData = data.daily.some((day) => day.p95 !== null);

  return (
    <ReportCard
      title={t("response.title")}
      description={t("response.description")}
      legend={
        hasData ? (
          <Legend>
            {PERCENTILES.map((key) => (
              <LegendItem key={key} color={PERCENTILE_COLORS[key]} shape="line">
                {key}
              </LegendItem>
            ))}
          </Legend>
        ) : null
      }
      table={{
        columns: [
          t("table.date"),
          ...PERCENTILES.map((key) => ({
            label: key,
            marker: { color: PERCENTILE_COLORS[key], shape: "line" as const },
          })),
        ],
        numeric: true,
        rows: data.daily
          .filter((day) => day.p95 !== null)
          .map((day) => [fmt.longDay(day.date), fmt.ms(day.p50), fmt.ms(day.p95), fmt.ms(day.p99)]),
      }}
    >
      {hasData ? <ResponseChart daily={data.daily} fmt={fmt} /> : <EmptyLine>{t("uptime.noData")}</EmptyLine>}
    </ReportCard>
  );
}

function FailuresCard({ data, fmt }: { data: ReportOverview; fmt: ReportFormat }) {
  const t = useTranslations("reports");
  const failing = data.daily.filter((day) => FAILURE_KINDS.some((kind) => day.failures[kind] > 0));

  return (
    <ReportCard
      title={t("failures.title")}
      description={t("failures.description")}
      legend={
        failing.length > 0 ? (
          <Legend>
            {FAILURE_KINDS.map((kind) => (
              <LegendItem key={kind} color={FAILURE_COLORS[kind]}>
                {t(`failures.kinds.${kind}`)}
              </LegendItem>
            ))}
          </Legend>
        ) : null
      }
      table={{
        columns: [
          t("table.date"),
          ...FAILURE_KINDS.map((kind) => ({
            label: t(`failures.kinds.${kind}`),
            marker: { color: FAILURE_COLORS[kind] },
          })),
        ],
        numeric: true,
        rows: failing.map((day) => [
          fmt.longDay(day.date),
          ...FAILURE_KINDS.map((kind) => ({ value: fmt.count(day.failures[kind]), muted: day.failures[kind] === 0 })),
        ]),
        footer: [
          t("table.total"),
          ...FAILURE_KINDS.map((kind) => fmt.count(failing.reduce((sum, day) => sum + day.failures[kind], 0))),
        ],
      }}
    >
      {failing.length > 0 ? (
        <FailuresChart daily={data.daily} fmt={fmt} />
      ) : (
        <EmptyLine>{t("failures.none")}</EmptyLine>
      )}
    </ReportCard>
  );
}

function CausesCard({ data, fmt }: { data: ReportOverview; fmt: ReportFormat }) {
  const t = useTranslations("reports.causes");
  const tt = useTranslations("reports.table");
  const total = data.causes.reduce((sum, cause) => sum + cause.incidents, 0);
  const max = Math.max(1, ...data.causes.map((cause) => cause.incidents));
  const rows = data.causes.map((cause) => ({
    key: cause.category,
    label: t(`categories.${cause.category}`),
    value: cause.incidents,
    display: fmt.count(cause.incidents),
  }));

  return (
    <ReportCard
      title={t("title")}
      description={t("description")}
      table={{
        columns: [tt("cause"), tt("incidents"), tt("share")],
        numeric: true,
        rows: rows.map((row) => [
          row.label,
          { value: row.display, share: row.value / max },
          { value: fmt.percent((row.value / total) * 100, 0), muted: true },
        ]),
        footer: [tt("total"), fmt.count(total), ""],
      }}
    >
      {rows.length > 0 ? <RankedBars items={rows} label={t("title")} /> : <EmptyLine>{t("none")}</EmptyLine>}
    </ReportCard>
  );
}

export function NoisiestCard({ data, fmt }: { data: ReportOverview; fmt: ReportFormat }) {
  const t = useTranslations("reports.noisiest");
  const tt = useTranslations("reports.table");
  const max = Math.max(1, ...data.noisiest.map((row) => row.incidents));
  const rows = data.noisiest.map((row) => ({
    key: row.monitor_id,
    label: row.name,
    note: t("downtime", { time: fmt.duration(row.downtime_seconds) }),
    value: row.incidents,
    display: fmt.count(row.incidents),
    href: `/monitors/${row.monitor_id}`,
  }));

  return (
    <ReportCard
      title={t("title")}
      description={t("description")}
      table={{
        columns: [tt("monitor"), tt("incidents"), tt("downtime")],
        numeric: true,
        rows: data.noisiest.map((row) => [
          row.name,
          { value: fmt.count(row.incidents), share: row.incidents / max },
          { value: fmt.duration(row.downtime_seconds), muted: row.downtime_seconds === 0 },
        ]),
      }}
    >
      {rows.length > 0 ? <RankedBars items={rows} label={t("title")} /> : <EmptyLine>{t("none")}</EmptyLine>}
    </ReportCard>
  );
}

function RespondersCard({ data, fmt }: { data: ReportOverview; fmt: ReportFormat }) {
  const t = useTranslations("reports.responders");

  return (
    <ReportCard title={t("title")} description={t("description")}>
      {data.responders.length === 0 ? (
        <EmptyLine>{t("none")}</EmptyLine>
      ) : (
        <ul className="grid divide-y">
          {data.responders.map((row) => (
            <li key={row.user_id} className="grid gap-2 py-3 first:pt-0 last:pb-0">
              <p className="truncate text-sm font-medium">
                {row.name ?? <span className="font-normal text-muted-foreground">{t("former")}</span>}
              </p>
              <dl className="grid grid-cols-3 gap-3 text-sm">
                {(
                  [
                    [t("acknowledged"), fmt.count(row.acknowledged)],
                    [t("afterHours"), fmt.count(row.after_hours)],
                    [t("mtta"), fmt.duration(row.mtta_seconds)],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="grid gap-0.5">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      )}
    </ReportCard>
  );
}

export function RegionsCard({ data, fmt }: { data: ReportOverview; fmt: ReportFormat }) {
  const t = useTranslations("reports.regions");
  const tt = useTranslations("reports.table");
  const slowest = Math.max(1, ...data.regions.map((region) => region.p95_ms ?? 0));
  const rows = data.regions
    .filter((region) => region.p95_ms !== null)
    .map((region) => ({
      key: region.region,
      label: region.name,
      note: t("uptime", { uptime: fmt.uptime(region.uptime_percentage) }),
      value: region.p95_ms ?? 0,
      display: fmt.ms(region.p95_ms),
    }));

  return (
    <ReportCard
      title={t("title")}
      description={t("description")}
      table={{
        columns: [tt("region"), tt("uptime"), "p95"],
        numeric: true,
        rows: data.regions.map((region) => [
          region.name,
          { value: fmt.uptime(region.uptime_percentage), tone: uptimeTone(region.uptime_percentage) },
          { value: fmt.ms(region.p95_ms), share: region.p95_ms === null ? undefined : region.p95_ms / slowest },
        ]),
      }}
    >
      <RankedBars items={rows} label={t("title")} />
    </ReportCard>
  );
}

export function ReportSkeleton() {
  return (
    <div className="grid gap-6" aria-hidden>
      <Skeleton className="h-[24rem] rounded-lg" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-lg" />
        <Skeleton className="h-80 rounded-lg" />
      </div>
      <Skeleton className="h-64 rounded-lg" />
    </div>
  );
}
