"use client";

import { useNow, useTranslations } from "next-intl";

import { useDuration } from "@/hooks/use-duration";
import type { Incident } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export function IncidentStatusBadge({ status, className }: { status: Incident["status"]; className?: string }) {
  const t = useTranslations("incidents.status");

  return (
    // As a dot and a word: an open incident is red, a resolved one is quiet.
    <span
      className={cn(
        "inline-flex items-center gap-2 text-sm whitespace-nowrap",
        status === "open" ? "text-down" : "text-muted-foreground",
        className,
      )}
    >
      <span
        className={cn("size-2 shrink-0 rounded-full", status === "open" ? "bg-down" : "bg-up")}
        aria-hidden="true"
      />
      {t(status)}
    </span>
  );
}

/** The incident's length; ongoing incidents keep counting. */
export function useIncidentSeconds(
  incident: Pick<Incident, "status" | "started_at" | "resolved_at" | "duration_seconds">,
) {
  const now = useNow({ updateInterval: 30_000 });

  if (incident.status === "open") {
    return Math.max(0, (now.getTime() - new Date(incident.started_at).getTime()) / 1000);
  }

  return incident.duration_seconds;
}

export function IncidentDuration({
  incident,
  verbose = false,
}: {
  incident: Pick<Incident, "status" | "started_at" | "resolved_at" | "duration_seconds">;
  verbose?: boolean;
}) {
  const t = useTranslations("incidents");
  const duration = useDuration();
  const seconds = useIncidentSeconds(incident);
  const value = duration(seconds);

  if (!verbose) {
    return <span className="tabular-nums">{value}</span>;
  }

  return (
    <span>{incident.status === "open" ? t("ongoingFor", { duration: value }) : t("lasted", { duration: value })}</span>
  );
}
