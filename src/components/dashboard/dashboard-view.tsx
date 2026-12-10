"use client";

import { ActivityIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

import { useCan, useSession } from "@/components/app/session-provider";
import { EmptyState } from "@/components/empty-state";
import { IncidentDuration, IncidentStatusBadge } from "@/components/incidents/incident-bits";
import { MonitorRowUptime } from "@/components/monitors/monitor-row-uptime";
import { monitorState, StatusDot } from "@/components/monitors/status";
import { PageHeader } from "@/components/page-header";
import { QueryError } from "@/components/query-error";
import { RelativeTime } from "@/components/relative-time";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Monitor, QuotaSummary } from "@/lib/api/types";
import { useIncidents, useMonitoringUsage, useMonitors, useOpenIncidentCount } from "@/lib/queries";
import { cn } from "@/lib/utils";

import { DashboardInsights } from "./dashboard-insights";
import { DashboardSpark } from "./dashboard-spark";
import { DashboardTrend } from "./dashboard-trend";
import { DashboardUpcoming } from "./dashboard-upcoming";

const ORDER: Record<string, number> = { down: 0, pending: 1, up: 2, paused: 3 };

/** One cell of the stats strip: a label and a large number. */
function Stat({
  label,
  value,
  tone,
  footer,
}: {
  label: string;
  value: React.ReactNode;
  tone?: "up" | "down" | "paused";
  /** Under the number: a sparkline or a quota meter. */
  footer?: React.ReactNode;
}) {
  return (
    <div className="grid content-start gap-1.5 bg-background px-5 py-4">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        {tone ? (
          <span
            className={cn("size-2 rounded-full", tone === "up" ? "bg-up" : tone === "down" ? "bg-down" : "bg-paused")}
            aria-hidden="true"
          />
        ) : null}
        {label}
      </span>
      <span className="text-3xl font-semibold tracking-[-0.03em] tabular-nums">{value}</span>
      {footer ? <div className="mt-1">{footer}</div> : null}
    </div>
  );
}

/** Monitors used against the plan's allowance, as a thin meter and its words; nothing when unlimited. */
function Quota({ quota }: { quota: QuotaSummary | undefined }) {
  const t = useTranslations("dashboard");
  const format = useFormatter();

  if (!quota || quota.limit <= 0) {
    return null;
  }

  const used = Math.min(100, (quota.current / quota.limit) * 100);
  const full = quota.remaining <= 0;

  return (
    <div className="grid gap-1.5">
      <div
        className="h-1 overflow-hidden rounded-full bg-muted"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={quota.limit}
        aria-valuenow={quota.current}
        aria-label={t("quota.label")}
      >
        <div
          className={cn("h-full rounded-full", full ? "bg-down" : "bg-muted-foreground/50")}
          style={{ width: `${used}%` }}
        />
      </div>
      <p className={cn("text-xs", full ? "text-down" : "text-muted-foreground")}>
        {t("quota.used", { current: format.number(quota.current), limit: format.number(quota.limit) })}
      </p>
    </div>
  );
}

/** The verdict across all monitors, as the stats block's first row: a dot and a sentence. */
function Summary({ monitors, quota }: { monitors: Monitor[]; quota: QuotaSummary | undefined }) {
  const t = useTranslations("dashboard");
  const active = monitors.filter((monitor) => !monitor.is_paused);
  const down = active.filter((monitor) => monitor.status === "down").length;

  if (active.length === 0) {
    return null;
  }

  return (
    // Four columns like the stats under it, so the quota sits right above the last cell.
    <div className="grid items-center gap-x-10 gap-y-4 bg-background px-5 py-4 lg:grid-cols-4">
      <div className="flex items-start gap-3 lg:col-span-3">
        <span className={cn("mt-2 size-2 shrink-0 rounded-full", down > 0 ? "bg-down" : "bg-up")} aria-hidden="true" />
        <div className="grid gap-0.5">
          <p className={cn("font-medium", down > 0 && "text-down")}>
            {down > 0 ? t("someDown", { count: down }) : t("allOperational")}
          </p>
          <p className="text-sm text-muted-foreground">
            {down > 0 ? t("someDownDescription") : t("allOperationalDescription", { count: active.length })}
          </p>
        </div>
      </div>
      <Quota quota={quota} />
    </div>
  );
}

/** A card's "view all" link: plain text in the header, no arrow. */
function ViewAll({ href }: { href: string }) {
  const tc = useTranslations("common");

  return (
    <Link
      href={href}
      className="rounded-sm text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      {tc("actions.viewAll")}
    </Link>
  );
}

export function DashboardView() {
  const t = useTranslations("dashboard");
  const tm = useTranslations("monitors");
  const format = useFormatter();
  const { organization } = useSession();
  const can = useCan();

  const monitors = useMonitors({ per_page: 100, include: "uptime" });
  const incidents = useIncidents({ per_page: 6 });
  const openIncidents = useOpenIncidentCount();
  const usage = useMonitoringUsage();

  if (monitors.isError) {
    return (
      <>
        <PageHeader title={t("title")} description={organization.name} />
        <QueryError error={monitors.error} onRetry={() => monitors.refetch()} />
      </>
    );
  }

  const list = monitors.data?.data ?? [];

  if (monitors.data && list.length === 0) {
    return (
      <>
        <PageHeader title={t("title")} description={organization.name} />
        <EmptyState
          icon={ActivityIcon}
          title={t("getStarted.title")}
          description={t("getStarted.description")}
          action={
            can("monitors.manage") ? (
              <Button asChild>
                <Link href="/monitors/new">
                  <PlusIcon />
                  {t("getStarted.action")}
                </Link>
              </Button>
            ) : null
          }
        />
      </>
    );
  }

  const counts = {
    up: list.filter((monitor) => monitorState(monitor) === "up").length,
    down: list.filter((monitor) => monitorState(monitor) === "down").length,
    paused: list.filter((monitor) => monitorState(monitor) === "paused").length,
  };
  const sorted = [...list].sort(
    (a, b) => ORDER[monitorState(a)] - ORDER[monitorState(b)] || a.name.localeCompare(b.name),
  );

  return (
    <>
      <PageHeader title={t("title")} description={organization.name} />

      <div className="grid gap-6">
        {/* The verdict and the counts as one block of cells. */}
        <div className="grid gap-px overflow-hidden rounded-lg border bg-border bg-clip-padding">
          {monitors.isPending ? (
            <Skeleton className="h-[74px] rounded-none" />
          ) : (
            <Summary monitors={list} quota={usage.data?.monitors} />
          )}
          <div className="grid grid-cols-2 gap-px lg:grid-cols-4">
            <Stat
              label={t("stats.up")}
              tone="up"
              value={monitors.isPending ? <Skeleton className="h-8 w-10" /> : counts.up}
            />
            <Stat
              label={t("stats.down")}
              tone="down"
              value={monitors.isPending ? <Skeleton className="h-8 w-10" /> : counts.down}
            />
            <Stat
              label={t("stats.openIncidents")}
              value={openIncidents.isPending ? <Skeleton className="h-8 w-10" /> : (openIncidents.data ?? 0)}
              footer={<DashboardSpark metric="incidents" />}
            />
            <Stat
              label={t("stats.checksThisMonth")}
              value={
                usage.isPending ? <Skeleton className="h-8 w-16" /> : format.number(usage.data?.checks_this_month ?? 0)
              }
              footer={<DashboardSpark metric="checks" />}
            />
          </div>
        </div>

        {/* The same 3:2 split as the row under it, so both rows share one vertical line. */}
        <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <DashboardTrend />
          <DashboardUpcoming monitors={list} />
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card className="gap-4">
            <CardHeader>
              <CardTitle>{t("monitors")}</CardTitle>
              <CardDescription>{t("monitorsDescription")}</CardDescription>
              <CardAction>
                <ViewAll href="/monitors" />
              </CardAction>
            </CardHeader>
            <CardContent className="px-2">
              <ul className="grid">
                {monitors.isPending
                  ? Array.from({ length: 5 }, (_, index) => (
                      <li key={index} className="flex items-center gap-3 px-4 py-3">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-5 flex-1" />
                      </li>
                    ))
                  : sorted.slice(0, 8).map((monitor) => (
                      <li key={monitor.id}>
                        <Link
                          href={`/monitors/${monitor.id}`}
                          className="grid items-center gap-x-4 gap-y-2 rounded-md px-4 py-2.5 outline-none hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:grid-cols-[minmax(0,11rem)_1fr]"
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <StatusDot state={monitorState(monitor)} />
                            <span className="truncate text-sm font-medium">{monitor.name}</span>
                          </span>
                          {monitor.is_paused ? (
                            <span className="text-sm text-muted-foreground">{tm("status.paused")}</span>
                          ) : (
                            <MonitorRowUptime uptime={monitor.uptime} />
                          )}
                        </Link>
                      </li>
                    ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="gap-4">
            <CardHeader>
              <CardTitle>{t("incidents")}</CardTitle>
              <CardDescription>{t("incidentsDescription")}</CardDescription>
              <CardAction>
                <ViewAll href="/incidents" />
              </CardAction>
            </CardHeader>
            <CardContent className="px-2">
              {incidents.isPending ? (
                <div className="grid gap-3 px-4">
                  {Array.from({ length: 4 }, (_, index) => (
                    <Skeleton key={index} className="h-10" />
                  ))}
                </div>
              ) : incidents.data && incidents.data.data.length > 0 ? (
                <ul className="grid">
                  {incidents.data.data.map((incident) => (
                    <li key={incident.id}>
                      <Link
                        href={`/incidents/${incident.id}`}
                        className="flex items-center justify-between gap-3 rounded-md px-4 py-2.5 outline-none hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        <span className="grid min-w-0 gap-0.5">
                          <span className="truncate text-sm font-medium">
                            {incident.title ?? incident.monitor?.name ?? "—"}
                          </span>
                          <span className="truncate text-xs text-muted-foreground">
                            <RelativeTime value={incident.started_at} /> · <IncidentDuration incident={incident} />
                          </span>
                        </span>
                        <IncidentStatusBadge status={incident.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-4 py-6 text-center text-sm text-muted-foreground">{t("noIncidents")}</p>
              )}
            </CardContent>
          </Card>
        </div>

        <DashboardInsights />
      </div>
    </>
  );
}
