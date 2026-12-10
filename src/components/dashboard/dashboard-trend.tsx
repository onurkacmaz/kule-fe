"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { QueryError } from "@/components/query-error";
import { TotalDelta } from "@/components/reports/report-body";
import { PERCENTILE_COLORS, PERCENTILES, ResponseChart, UptimeChart } from "@/components/reports/report-charts";
import { EmptyLine, Legend, LegendItem } from "@/components/reports/report-parts";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { useDashboardReport } from "./use-dashboard-report";

/** One figure of the trend card: a label, the value and its change against the 30 days before. */
function Figure({ label, value, delta }: { label: string; value: string; delta: React.ReactNode }) {
  return (
    // Rows from the parent grid: a label that wraps never pushes its value below its neighbours'.
    <div className="row-span-3 grid grid-rows-subgrid gap-y-1">
      <p className="self-end text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold tracking-[-0.02em] tabular-nums">{value}</p>
      <div>{delta}</div>
    </div>
  );
}

/** The last 30 days across every monitor: four figures with their change, then uptime or response time by day. */
export function DashboardTrend() {
  const t = useTranslations("dashboard.trend");
  const tk = useTranslations("reports.kpi");
  const { report, fmt } = useDashboardReport();
  const data = report.data;
  const hasUptime = data?.daily.some((day) => day.uptime_percentage !== null) ?? false;
  const hasResponse = data?.daily.some((day) => day.p95 !== null) ?? false;

  return (
    <Card className="gap-4">
      <Tabs defaultValue="uptime" className="contents">
        <CardHeader className="max-sm:has-data-[slot=card-action]:grid-cols-1">
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>{t("description")}</CardDescription>
          <CardAction className="flex items-center gap-4 max-sm:col-start-1 max-sm:row-span-1 max-sm:row-start-3 max-sm:mt-2 max-sm:justify-self-start">
            <TabsList aria-label={t("chart")}>
              <TabsTrigger value="uptime">{t("uptime")}</TabsTrigger>
              <TabsTrigger value="response">{t("response")}</TabsTrigger>
            </TabsList>
          </CardAction>
        </CardHeader>

        <CardContent className="grid min-w-0 gap-6">
          {report.isError ? (
            <QueryError error={report.error} onRetry={() => report.refetch()} />
          ) : !data ? (
            <div className="grid gap-6" aria-hidden>
              <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                {Array.from({ length: 4 }, (_, index) => (
                  <div key={index} className="grid gap-2">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-7 w-24" />
                  </div>
                ))}
              </div>
              <Skeleton className="h-56" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                <Figure
                  label={tk("uptime")}
                  value={fmt.uptime(data.totals.uptime_percentage)}
                  delta={<TotalDelta data={data} fmt={fmt} metric="uptime_percentage" kind="points" higherIsBetter />}
                />
                <Figure
                  label={tk("p95")}
                  value={fmt.ms(data.totals.p95_ms)}
                  delta={<TotalDelta data={data} fmt={fmt} metric="p95_ms" kind="ms" higherIsBetter={false} />}
                />
                <Figure
                  label={tk("mtta")}
                  value={fmt.duration(data.totals.mtta_seconds)}
                  delta={
                    <TotalDelta data={data} fmt={fmt} metric="mtta_seconds" kind="duration" higherIsBetter={false} />
                  }
                />
                <Figure
                  label={tk("mttr")}
                  value={fmt.duration(data.totals.mttr_seconds)}
                  delta={
                    <TotalDelta data={data} fmt={fmt} metric="mttr_seconds" kind="duration" higherIsBetter={false} />
                  }
                />
              </div>

              <TabsContent value="uptime" className="grid min-w-0 gap-3">
                {hasUptime ? (
                  <UptimeChart daily={data.daily} target={null} maintenance={data.maintenance} fmt={fmt} />
                ) : (
                  <EmptyLine>{t("noData")}</EmptyLine>
                )}
              </TabsContent>
              <TabsContent value="response" className="grid min-w-0 gap-3">
                {hasResponse ? (
                  <>
                    <Legend>
                      {PERCENTILES.map((key) => (
                        <LegendItem key={key} color={PERCENTILE_COLORS[key]} shape="line">
                          {key}
                        </LegendItem>
                      ))}
                    </Legend>
                    <ResponseChart daily={data.daily} fmt={fmt} />
                  </>
                ) : (
                  <EmptyLine>{t("noData")}</EmptyLine>
                )}
              </TabsContent>

              <Link
                href="/reports"
                className="justify-self-start rounded-sm text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {t("openReport")}
              </Link>
            </>
          )}
        </CardContent>
      </Tabs>
    </Card>
  );
}
