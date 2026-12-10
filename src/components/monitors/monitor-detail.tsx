"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useNow, useTranslations } from "next-intl";
import { useState } from "react";

import { useCan } from "@/components/app/session-provider";
import { IncidentsTable } from "@/components/incidents/incidents-table";
import { MonitorActions } from "@/components/monitors/monitor-actions";
import { MonitorChecks } from "@/components/monitors/monitor-checks";
import { MonitorConfiguration } from "@/components/monitors/monitor-configuration";
import { MonitorReports } from "@/components/monitors/monitor-reports";
import { MonitorSubtitle } from "@/components/monitors/monitors-view";
import { PerformanceCard } from "@/components/monitors/performance-card";
import { ResponseTimeChart } from "@/components/monitors/response-time-chart";
import { MonitorStatusBadge, monitorState } from "@/components/monitors/status";
import { UptimeBars, UptimeBarsSkeleton } from "@/components/monitors/uptime-bars";
import { PageHeader } from "@/components/page-header";
import { useDuration } from "@/hooks/use-duration";
import { Pagination } from "@/components/pagination";
import { QueryError } from "@/components/query-error";
import { RelativeTime } from "@/components/relative-time";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Monitor } from "@/lib/api/types";
import { formatMs, formatUptime } from "@/lib/format";
import { useIncidents, useMonitor, useMonitorUptime } from "@/lib/queries";

/** One cell of the stats strip. */
function StatCard({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid content-start gap-1.5 bg-background px-5 py-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-3xl font-semibold tracking-[-0.03em] tabular-nums">{value}</span>
    </div>
  );
}

function MonitorIncidents({ monitorId }: { monitorId: string }) {
  const t = useTranslations("monitors.detail");
  const [page, setPage] = useState(1);
  const incidents = useIncidents({ monitor_id: monitorId, page, per_page: 20 });

  if (incidents.isError) {
    return <QueryError error={incidents.error} onRetry={() => incidents.refetch()} />;
  }

  return (
    <div className="grid gap-4">
      <IncidentsTable
        incidents={incidents.data?.data}
        loading={incidents.isPending}
        showMonitor={false}
        emptyMessage={t("noIncidents")}
      />
      {incidents.data ? <Pagination meta={incidents.data.meta} onPageChange={setPage} /> : null}
    </div>
  );
}

function StatusMeta({ monitor }: { monitor: Monitor }) {
  const t = useTranslations("monitors.detail");
  const duration = useDuration();
  const now = useNow({ updateInterval: 30_000 });
  const state = monitorState(monitor);

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
      <MonitorStatusBadge state={state} type={monitor.type} />
      <span className="flex max-w-full min-w-0">
        <MonitorSubtitle monitor={monitor} />
      </span>
      {monitor.flapping_since ? (
        <Badge variant="outline" className="border-degraded/50 text-degraded">
          {t("flapping")}
        </Badge>
      ) : null}
      {monitor.parent_monitor_id ? <ParentLink id={monitor.parent_monitor_id} /> : null}
      {monitor.last_status_change_at && state !== "pending" ? (
        <time dateTime={monitor.last_status_change_at}>
          {t("since", {
            duration: duration((now.getTime() - new Date(monitor.last_status_change_at).getTime()) / 1000),
          })}
        </time>
      ) : null}
    </div>
  );
}

/** The monitor this one depends on. */
function ParentLink({ id }: { id: string }) {
  const t = useTranslations("monitors.detail");
  const parent = useMonitor(id);

  if (!parent.data) return null;

  return (
    <span>
      {t.rich("dependsOn", {
        monitor: () => (
          <Link href={`/monitors/${id}`} className="font-medium text-foreground underline-offset-4 hover:underline">
            {parent.data.name}
          </Link>
        ),
      })}
    </span>
  );
}

export function MonitorDetail({ id }: { id: string }) {
  const t = useTranslations("monitors");
  const locale = useLocale();
  const can = useCan();
  const monitor = useMonitor(id);
  const uptime = useMonitorUptime(id, 30);
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  if (monitor.isError) {
    return (
      <>
        <PageHeader title={t("title")} back={{ href: "/monitors", label: t("title") }} />
        <QueryError error={monitor.error} onRetry={() => monitor.refetch()} />
      </>
    );
  }

  if (monitor.isPending) {
    return (
      <div className="grid gap-6">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border bg-clip-padding lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-[92px] rounded-none" />
          ))}
        </div>
        <Skeleton className="h-40 rounded-lg" />
      </div>
    );
  }

  const data = monitor.data;
  const stats = data.stats;
  const isHttp = data.type === "http" || data.type === "api_flow";
  const isBrowser = data.type === "browser";

  // The open tab lives in the address, so a monitor's report can be linked and its filters reload in place.
  const tabs = [...(isHttp || isBrowser ? ["checks"] : []), "incidents", "reports", "configuration"];
  const defaultTab = isHttp || isBrowser ? "checks" : "configuration";
  const requested = params.get("tab");
  const tab = requested && tabs.includes(requested) ? requested : defaultTab;
  const openTab = (value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value === defaultTab) next.delete("tab");
    else next.set("tab", value);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return (
    <>
      <PageHeader
        back={{ href: "/monitors", label: t("title") }}
        title={data.name}
        meta={<StatusMeta monitor={data} />}
        actions={can("monitors.manage") ? <MonitorActions monitor={data} /> : null}
      />

      <div className="grid gap-6">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border bg-clip-padding lg:grid-cols-4">
          <StatCard label={t("detail.uptime24h")} value={formatUptime(stats?.last_24h.uptime_percentage, locale)} />
          <StatCard label={t("detail.uptime7d")} value={formatUptime(stats?.last_7d.uptime_percentage, locale)} />
          <StatCard label={t("detail.uptime30d")} value={formatUptime(stats?.last_30d.uptime_percentage, locale)} />
          {isHttp || isBrowser ? (
            <StatCard label={t("detail.avgResponse")} value={formatMs(stats?.last_24h.avg_response_time_ms, locale)} />
          ) : data.type === "inbound" ? (
            <StatCard
              label={t("detail.lastCheck")}
              value={<RelativeTime value={data.last_checked_at} className="text-base font-medium" />}
            />
          ) : (
            <StatCard
              label={t("detail.lastPing")}
              value={<RelativeTime value={data.heartbeat?.last_received_at} className="text-base font-medium" />}
            />
          )}
        </div>

        {stats?.slo ? <SloCard slo={stats.slo} /> : null}

        <Card className="gap-4">
          <CardHeader>
            <CardTitle>{t("detail.history")}</CardTitle>
            <CardDescription>
              {t("detail.historyDescription", { timezone: uptime.data?.timezone ?? "UTC" })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {uptime.data ? (
              <UptimeBars days={uptime.data.days} className="h-10" timeZone={uptime.data.timezone} />
            ) : (
              <UptimeBarsSkeleton className="h-10" />
            )}
          </CardContent>
        </Card>

        {isHttp ? (
          <Card className="gap-4">
            <CardHeader>
              <CardTitle>{t("detail.responseTime")}</CardTitle>
              <CardDescription>{t("detail.responseTimeDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              {uptime.data ? (
                <ResponseTimeChart days={uptime.data.days} timeZone={uptime.data.timezone} />
              ) : (
                <Skeleton className="h-56" />
              )}
            </CardContent>
          </Card>
        ) : null}

        {data.type !== "heartbeat" && data.type !== "inbound" ? (
          <PerformanceCard monitorId={data.id} timeZone={uptime.data?.timezone ?? "UTC"} />
        ) : null}

        <Tabs value={tab} onValueChange={openTab} className="gap-4">
          <TabsList variant="line">
            {isHttp || isBrowser ? <TabsTrigger value="checks">{t("detail.checks")}</TabsTrigger> : null}
            <TabsTrigger value="incidents">{t("detail.incidents")}</TabsTrigger>
            <TabsTrigger value="reports">{t("detail.reports")}</TabsTrigger>
            <TabsTrigger value="configuration">{t("detail.configuration")}</TabsTrigger>
          </TabsList>
          {isHttp || isBrowser ? (
            <TabsContent value="checks">
              <MonitorChecks monitorId={data.id} />
            </TabsContent>
          ) : null}
          <TabsContent value="incidents">
            <MonitorIncidents monitorId={data.id} />
          </TabsContent>
          <TabsContent value="reports">
            <MonitorReports monitorId={data.id} />
          </TabsContent>
          <TabsContent value="configuration">
            <Card className="py-2">
              <CardContent>
                <MonitorConfiguration monitor={data} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}

function SloCard({ slo }: { slo: NonNullable<NonNullable<Monitor["stats"]>["slo"]> }) {
  const t = useTranslations("monitors.detail.slo");
  const duration = useDuration();
  const used = Math.min(100, slo.budget_used_percentage);

  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle>{t("title", { target: slo.target })}</CardTitle>
        <CardDescription>{t("description", { days: slo.period_days })}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <div
          className="h-2 overflow-hidden rounded-full bg-muted"
          role="img"
          aria-label={t("used", { value: slo.budget_used_percentage })}
        >
          <div
            className={slo.met ? "h-full rounded-full bg-foreground/70" : "h-full rounded-full bg-down"}
            style={{ width: `${used}%` }}
          />
        </div>
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <span>{t("used", { value: slo.budget_used_percentage })}</span>
          <span className={slo.met ? "text-muted-foreground" : "font-medium text-down"}>
            {slo.remaining_seconds >= 0
              ? t("remaining", { duration: duration(slo.remaining_seconds) })
              : t("exceeded", { duration: duration(-slo.remaining_seconds) })}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          {t("downtime", { downtime: duration(slo.downtime_seconds), allowed: duration(slo.allowed_downtime_seconds) })}
        </p>
      </CardContent>
    </Card>
  );
}
