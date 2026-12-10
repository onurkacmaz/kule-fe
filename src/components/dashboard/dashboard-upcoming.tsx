"use client";

import Link from "next/link";
import { useFormatter, useNow, useTranslations } from "next-intl";

import { QueryError } from "@/components/query-error";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { ExpirationInfo, MaintenanceWindow, Monitor, OnCallSchedule } from "@/lib/api/types";
import { useMaintenanceWindows, useMonitors, useOnCallSchedules } from "@/lib/queries";
import { cn } from "@/lib/utils";

/** How far ahead an expiry is shown when the monitor has no alert window of its own. */
const EXPIRY_HORIZON_DAYS = 30;
/** The longest alert window a monitor can have (domains): the server returns every candidate within it. */
const LONGEST_ALERT_DAYS = 120;
const MAX_ROWS = 4;

interface Expiry {
  key: string;
  monitor: Pick<Monitor, "id" | "name">;
  what: "certificate" | "domain";
  daysLeft: number;
  /** Inside the monitor's own alert window, or already past. */
  urgent: boolean;
  /** The last check failed: the date is the last one known and may be stale. */
  failed: boolean;
}

/** Certificates and domains that expire soon, the expired first, then by days left. */
export function expiriesOf(monitors: Monitor[]): Expiry[] {
  const rows: Expiry[] = [];

  for (const monitor of monitors) {
    for (const what of ["certificate", "domain"] as const) {
      const info: ExpirationInfo | undefined = monitor[what];

      if (!info || info.days_left === null || info.expires_at === null) continue;

      const window = info.alert_days ?? EXPIRY_HORIZON_DAYS;
      if (info.days_left > Math.max(window, EXPIRY_HORIZON_DAYS)) continue;

      rows.push({
        key: `${monitor.id}-${what}`,
        monitor: { id: monitor.id, name: monitor.name },
        what,
        daysLeft: info.days_left,
        // A stale date is shown as a failed check, never as an alarm.
        urgent: info.error === null && info.days_left <= window,
        failed: info.error !== null,
      });
    }
  }

  return rows.sort((a, b) => a.daysLeft - b.daysLeft);
}

/** The shift running now in each schedule; a schedule between shifts has nobody. */
export function onCallNow(schedules: OnCallSchedule[], now: Date) {
  const time = now.getTime();

  return schedules.map((schedule) => ({
    schedule,
    shift:
      schedule.shifts.find((shift) => Date.parse(shift.starts_at) <= time && time < Date.parse(shift.ends_at)) ?? null,
  }));
}

/** Windows still to come or running, the running first, then by start. */
export function upcomingWindows(windows: MaintenanceWindow[]): MaintenanceWindow[] {
  return windows
    .filter((window) => window.status !== "completed")
    .sort(
      (a, b) =>
        Number(b.status === "in_progress") - Number(a.status === "in_progress") ||
        Date.parse(a.starts_at) - Date.parse(b.starts_at),
    );
}

function Section({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-1">
      <h3 className="px-2 text-xs font-medium text-muted-foreground">
        <Link
          href={href}
          className="rounded-sm transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {title}
        </Link>
      </h3>
      <ul className="grid">{children}</ul>
    </section>
  );
}

/** A row: what it is on the left, when on the right. */
function Row({
  href,
  label,
  when,
  urgent,
}: {
  href: string;
  label: React.ReactNode;
  when: React.ReactNode;
  urgent?: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex items-baseline justify-between gap-4 rounded-md px-2 py-2 outline-none hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="min-w-0 truncate text-sm font-medium">{label}</span>
        <span
          className={cn("shrink-0 text-sm tabular-nums", urgent ? "font-medium text-down" : "text-muted-foreground")}
        >
          {when}
        </span>
      </Link>
    </li>
  );
}

/** What needs someone soon: who is on call, maintenance ahead, certificates and domains about to expire. */
export function DashboardUpcoming() {
  const t = useTranslations("dashboard.upcoming");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const schedules = useOnCallSchedules();
  const windows = useMaintenanceWindows();
  // Every monitor with something expiring, however many monitors there are; dates move slowly.
  const expiring = useMonitors({ expiring_within: LONGEST_ALERT_DAYS, per_page: 100 }, { refetchInterval: 5 * 60_000 });

  const pending = schedules.isPending || windows.isPending || expiring.isPending;
  const onCall = onCallNow(schedules.data ?? [], now);
  const maintenance = upcomingWindows(windows.data ?? []).slice(0, MAX_ROWS);
  const expiries = expiriesOf(expiring.data?.data ?? []);
  // A failed request is not an empty one: say so instead of an all-clear.
  const failed = [schedules, windows, expiring].filter((query) => query.isError);
  const empty = failed.length === 0 && onCall.length === 0 && maintenance.length === 0 && expiries.length === 0;

  const at = (value: string) =>
    format.dateTime(new Date(value), { weekday: "short", hour: "numeric", minute: "2-digit" });

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent className="grid content-start gap-5 px-4">
        {pending ? (
          <div className="grid gap-3 px-2" aria-hidden>
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-8" />
            ))}
          </div>
        ) : null}
        {!pending && failed.length > 0 ? (
          <QueryError
            error={failed[0].error}
            onRetry={() => failed.forEach((query) => query.refetch())}
            className="border-0 py-4"
          />
        ) : null}
        {pending ? null : empty ? (
          <div className="grid gap-1 px-2 py-6 text-center">
            <p className="text-sm font-medium">{t("empty")}</p>
            <p className="text-sm text-muted-foreground">{t("emptyDescription", { days: EXPIRY_HORIZON_DAYS })}</p>
          </div>
        ) : (
          <>
            {onCall.length > 0 ? (
              <Section title={t("onCall")} href="/settings/on-call">
                {onCall.slice(0, MAX_ROWS).map(({ schedule, shift }) => (
                  <Row
                    key={schedule.id}
                    href="/settings/on-call"
                    label={
                      shift ? (
                        <>
                          {shift.user_name ?? t("former")}
                          <span className="font-normal text-muted-foreground"> · {schedule.name}</span>
                        </>
                      ) : (
                        <>
                          <span className="font-normal text-muted-foreground">{t("nobody")}</span>
                          <span className="font-normal text-muted-foreground"> · {schedule.name}</span>
                        </>
                      )
                    }
                    when={shift ? t("until", { time: at(shift.ends_at) }) : null}
                    urgent={!shift}
                  />
                ))}
              </Section>
            ) : null}

            {maintenance.length > 0 ? (
              <Section title={t("maintenance")} href="/maintenance">
                {maintenance.map((window) => (
                  <Row
                    key={window.id}
                    href="/maintenance"
                    label={window.title}
                    when={
                      window.status === "in_progress"
                        ? t("running", { time: format.relativeTime(new Date(window.ends_at), now) })
                        : format.relativeTime(new Date(window.starts_at), now)
                    }
                  />
                ))}
              </Section>
            ) : null}

            {expiries.length > 0 ? (
              <Section title={t("expiring")} href="/monitors">
                {expiries.slice(0, MAX_ROWS).map((row) => (
                  <Row
                    key={row.key}
                    href={`/monitors/${row.monitor.id}`}
                    label={
                      <>
                        {row.monitor.name}
                        <span className="font-normal text-muted-foreground"> · {t(row.what)}</span>
                      </>
                    }
                    when={
                      row.failed
                        ? t("checkFailed")
                        : row.daysLeft < 0
                          ? t("expired")
                          : t("daysLeft", { count: row.daysLeft })
                    }
                    urgent={row.urgent}
                  />
                ))}
              </Section>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
