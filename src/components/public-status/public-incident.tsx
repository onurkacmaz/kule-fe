import { getFormatter, getTranslations } from "next-intl/server";

import type { Locale } from "@/i18n/config";
import type { PublicStatusPage } from "@/lib/api/types";
import { formatDuration } from "@/lib/format";
import { incidentUpdateTones } from "@/lib/incident-updates";
import { cn } from "@/lib/utils";

type PublicIncidentData = PublicStatusPage["incidents"][number];
type PublicIncidentUpdate = PublicIncidentData["updates"][number];

/** Updates shown before the older ones fold away. */
const VISIBLE_UPDATES = 3;

function UpdateItem({
  update,
  label,
  time,
  latest,
  last,
}: {
  update: PublicIncidentUpdate;
  label: string;
  time: string;
  latest: boolean;
  last: boolean;
}) {
  const tone = incidentUpdateTones[update.status] ?? incidentUpdateTones.monitoring;

  return (
    <li className={cn("relative grid gap-1 pl-6", !last && "pb-5")}>
      {!last ? <span className="absolute top-3 bottom-0 left-[5px] w-px bg-border" aria-hidden="true" /> : null}
      <span
        className={cn("absolute top-1.5 left-0 size-[11px] rounded-full ring-4 ring-card", tone.dot)}
        aria-hidden="true"
      />
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium">{label}</span>
        <time dateTime={update.created_at} className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {time}
        </time>
      </div>
      <p
        className={cn(
          "text-sm/relaxed break-words whitespace-pre-line",
          latest ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {update.message}
      </p>
    </li>
  );
}

/**
 * One incident on the public status page: its title, where it stands, and
 * the updates the team posted, newest first, with the older ones folded.
 */
export async function PublicIncident({
  incident,
  timeZone,
  locale,
}: {
  incident: PublicIncidentData;
  timeZone: string;
  locale: Locale;
}) {
  const t = await getTranslations({ locale, namespace: "publicStatus" });
  const unit = await getTranslations({ locale, namespace: "common.time" });
  const format = await getFormatter({ locale });

  const ongoing = incident.resolved_at === null;
  // Absent while the API runs a version without incident updates.
  const updates = incident.updates ?? [];
  const latest = updates[0];
  const duration = formatDuration(incident.duration_seconds, unit);

  // Where it stands: resolved, or what the team said last, or just ongoing.
  const phase = !ongoing
    ? { label: t("resolved"), dot: "bg-up" }
    : latest
      ? { label: t(`updateStatus.${latest.status}`), dot: incidentUpdateTones[latest.status]?.dot ?? "bg-down" }
      : { label: t("ongoing"), dot: "bg-down" };

  const day = (value: string) => format.dateTime(new Date(value), { dateStyle: "medium", timeZone });
  const startDay = day(incident.started_at);
  // Updates on the day the incident started only need the time.
  const updateTime = (value: string) =>
    format.dateTime(
      new Date(value),
      day(value) === startDay
        ? { timeStyle: "short", timeZone }
        : { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone },
    );
  const period = incident.resolved_at
    ? format.dateTimeRange(new Date(incident.started_at), new Date(incident.resolved_at), {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone,
      })
    : format.dateTime(new Date(incident.started_at), { dateStyle: "medium", timeStyle: "short", timeZone });

  const item = (update: PublicIncidentUpdate, index: number, last: boolean) => (
    <UpdateItem
      key={`${update.created_at}-${index}`}
      update={update}
      label={t(`updateStatus.${update.status}`)}
      time={updateTime(update.created_at)}
      latest={index === 0}
      last={last}
    />
  );
  const shown = updates.slice(0, VISIBLE_UPDATES);
  const folded = updates.slice(VISIBLE_UPDATES);

  return (
    <article className="overflow-hidden rounded-xl border bg-card shadow-xs">
      <header className="grid gap-1.5 px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <h3 className="min-w-0 font-semibold tracking-tight text-pretty">
            {incident.title ?? t("incidentTitle", { monitor: incident.monitor })}
          </h3>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border bg-background px-2.5 py-0.5 text-xs font-medium">
            <span className={cn("size-1.5 rounded-full", phase.dot)} aria-hidden="true" />
            {phase.label}
          </span>
        </div>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          {incident.title ? (
            <>
              <span>{t("affects", { monitor: incident.monitor })}</span>
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          <span>{period}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{ongoing ? t("startedAgo", { duration }) : t("lasted", { duration })}</span>
        </p>
      </header>

      {updates.length > 0 ? (
        <div className="border-t bg-muted/30 px-5 py-4">
          <ol>
            {shown.map((update, index) => item(update, index, index === shown.length - 1 && folded.length === 0))}
          </ol>
          {folded.length > 0 ? (
            <details className="group">
              <summary className="relative cursor-pointer list-none pt-0.5 pl-6 text-sm font-medium text-muted-foreground group-open:hidden hover:text-foreground focus-visible:rounded-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                <span className="absolute top-0 bottom-0 left-[5px] w-px border-l border-dashed" aria-hidden="true" />
                {t("earlierUpdates", { count: folded.length })}
              </summary>
              <ol>
                {folded.map((update, index) => item(update, VISIBLE_UPDATES + index, index === folded.length - 1))}
              </ol>
            </details>
          ) : null}
        </div>
      ) : null}

      {incident.postmortem ? (
        <details className="border-t px-5 py-4">
          <summary className="cursor-pointer text-sm font-medium">{t("postmortem")}</summary>
          <p className="mt-3 text-sm whitespace-pre-line">{incident.postmortem}</p>
        </details>
      ) : null}
    </article>
  );
}
