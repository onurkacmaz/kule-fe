"use client";

import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

import { useCan, useSession } from "@/components/app/session-provider";
import { AcknowledgeDialog } from "@/components/incidents/acknowledge-dialog";
import { IncidentDuration, IncidentStatusBadge } from "@/components/incidents/incident-bits";
import { PostmortemCard } from "@/components/incidents/postmortem-card";
import { IncidentUpdates } from "@/components/incidents/incident-updates";
import { RenameIncidentDialog } from "@/components/incidents/rename-incident-dialog";
import { PageHeader } from "@/components/page-header";
import { QueryError } from "@/components/query-error";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useInterval } from "@/hooks/use-duration";
import { useIncident, useMonitor } from "@/lib/queries";
import { cn } from "@/lib/utils";

function TimelineItem({
  tone,
  title,
  time,
  children,
  last = false,
}: {
  tone: "down" | "up" | "neutral";
  title: string;
  time?: string | null;
  children?: React.ReactNode;
  last?: boolean;
}) {
  const format = useFormatter();

  return (
    <li className="relative grid grid-cols-[1.25rem_1fr] gap-3 pb-6 last:pb-0">
      {!last ? <span className="absolute top-5 bottom-0 left-[0.55rem] w-px bg-border" aria-hidden="true" /> : null}
      <span
        className={cn(
          "relative mt-1 size-3 rounded-full ring-4 ring-card",
          tone === "down" ? "bg-down" : tone === "up" ? "bg-up" : "bg-muted-foreground",
        )}
        aria-hidden="true"
      />
      <div className="grid gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="text-sm font-medium">{title}</span>
          {time ? (
            <time dateTime={time} className="text-sm text-muted-foreground tabular-nums">
              {format.dateTime(new Date(time), { dateStyle: "medium", timeStyle: "medium" })}
            </time>
          ) : null}
        </div>
        {children ? <div className="text-sm text-muted-foreground">{children}</div> : null}
      </div>
    </li>
  );
}

export function IncidentDetail({ id }: { id: string }) {
  const t = useTranslations("incidents");
  const can = useCan();
  const { organization } = useSession();
  const interval = useInterval();
  const incident = useIncident(id);
  const monitor = useMonitor(incident.data?.monitor_id ?? "");

  if (incident.isError) {
    return (
      <>
        <PageHeader title={t("detail.title")} back={{ href: "/incidents", label: t("title") }} />
        <QueryError error={incident.error} onRetry={() => incident.refetch()} />
      </>
    );
  }

  if (incident.isPending) {
    return (
      <div className="grid gap-6">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const data = incident.data;
  const acknowledger = organization.users?.find((user) => user.id === data.acknowledged_by);
  const canManage = can("incidents.manage");
  const canAcknowledge = data.status === "open" && !data.acknowledged_at && canManage;

  return (
    <>
      <PageHeader
        back={{ href: "/incidents", label: t("title") }}
        title={data.title ?? data.monitor?.name ?? t("detail.title")}
        meta={
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <IncidentStatusBadge status={data.status} />
            <IncidentDuration incident={data} verbose />
          </div>
        }
        actions={
          canManage ? (
            <>
              <RenameIncidentDialog incident={data} />
              {canAcknowledge ? <AcknowledgeDialog incident={data} /> : null}
            </>
          ) : null
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-6">
          <IncidentUpdates incident={data} />
          <PostmortemCard key={data.updated_at} incident={data} canManage={canManage} />
          <Card>
            <CardHeader>
              <CardTitle>{t("detail.timeline")}</CardTitle>
            </CardHeader>
            <CardContent>
              <ol>
                <TimelineItem tone="down" title={t("detail.started")} time={data.started_at}>
                  {data.cause}
                </TimelineItem>
                {data.acknowledged_at ? (
                  <TimelineItem
                    tone="neutral"
                    title={
                      acknowledger ? `${t("detail.acknowledgedBy")} · ${acknowledger.name}` : t("detail.acknowledgedBy")
                    }
                    time={data.acknowledged_at}
                    last={data.status === "open"}
                  >
                    {data.acknowledgement_note ? (
                      <p className="whitespace-pre-line text-foreground/90">{data.acknowledgement_note}</p>
                    ) : null}
                  </TimelineItem>
                ) : null}
                {data.status === "resolved" ? (
                  <TimelineItem tone="up" title={t("detail.resolved")} time={data.resolved_at} last />
                ) : !data.acknowledged_at ? (
                  <TimelineItem tone="neutral" title={t("status.open")} last>
                    {monitor.data ? t("detail.stillDown", { interval: interval(monitor.data.interval_seconds) }) : null}
                  </TimelineItem>
                ) : null}
              </ol>
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardContent className="grid gap-4">
            <dl className="grid gap-4 text-sm">
              <div className="grid gap-1">
                <dt className="text-muted-foreground">{t("detail.monitor")}</dt>
                <dd className="font-medium">{data.monitor?.name ?? "—"}</dd>
                {data.monitor?.url ? (
                  <dd className="truncate font-mono text-xs text-muted-foreground">{data.monitor.url}</dd>
                ) : null}
              </div>
              <div className="grid gap-1">
                <dt className="text-muted-foreground">{t("detail.cause")}</dt>
                <dd>{data.cause ?? "—"}</dd>
              </div>
              {data.suppressed_reason ? (
                <div className="grid gap-1">
                  <dt className="text-muted-foreground">{t("detail.alerts")}</dt>
                  <dd>
                    {t(
                      data.suppressed_reason === "dependency"
                        ? "detail.suppressedDependency"
                        : "detail.suppressedFlapping",
                    )}
                    {data.suppressed_reason === "dependency" && data.suppressed_by_monitor_id ? (
                      <>
                        {" "}
                        <Link
                          href={`/monitors/${data.suppressed_by_monitor_id}`}
                          className="underline-offset-4 hover:underline"
                        >
                          {t("detail.viewCause")}
                        </Link>
                      </>
                    ) : null}
                  </dd>
                </div>
              ) : null}
              {data.escalation_step ? (
                <div className="grid gap-1">
                  <dt className="text-muted-foreground">{t("detail.escalation")}</dt>
                  <dd>{t("detail.escalatedSteps", { count: data.escalation_step })}</dd>
                </div>
              ) : null}
              <div className="grid gap-1">
                <dt className="text-muted-foreground">{t("detail.duration")}</dt>
                <dd>
                  <IncidentDuration incident={data} />
                </dd>
              </div>
            </dl>
            {data.monitor ? (
              <Button asChild variant="outline" size="sm" className="w-fit">
                <Link href={`/monitors/${data.monitor.id}`}>
                  {t("detail.viewMonitor")}
                  <ArrowRightIcon />
                </Link>
              </Button>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
