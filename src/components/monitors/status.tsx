"use client";

import { useTranslations } from "next-intl";

import type { Monitor } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export type MonitorState = "up" | "degraded" | "down" | "pending" | "paused";

export function monitorState(monitor: Pick<Monitor, "status" | "is_paused">): MonitorState {
  return monitor.is_paused ? "paused" : monitor.status;
}

const dotColor: Record<MonitorState, string> = {
  up: "bg-up",
  degraded: "bg-degraded",
  down: "bg-down",
  pending: "bg-pending",
  paused: "bg-paused",
};

/** A plain dot in the state's color. It does not pulse: an outage is told by color and text, not motion. */
export function StatusDot({ state, className }: { state: MonitorState; className?: string }) {
  return (
    <span className={cn("inline-flex size-2 shrink-0 rounded-full", dotColor[state], className)} aria-hidden="true" />
  );
}

/** Only a down monitor colors its label; the other states let the dot carry the color. */
const labelTone: Record<MonitorState, string> = {
  up: "text-foreground",
  degraded: "text-foreground",
  down: "text-down",
  pending: "text-muted-foreground",
  paused: "text-muted-foreground",
};

/**
 * The state as a dot and a word, not a tinted pill. An incoming-alerts monitor stays pending
 * until a tool posts to it, which is the healthy case, so it reads "Listening" instead.
 */
export function MonitorStatusBadge({
  state,
  type,
  className,
}: {
  state: MonitorState;
  type?: Monitor["type"];
  className?: string;
}) {
  const t = useTranslations("monitors.status");

  return (
    <span className={cn("inline-flex items-center gap-2 text-sm whitespace-nowrap", labelTone[state], className)}>
      <span className={cn("size-2 shrink-0 rounded-full", dotColor[state])} aria-hidden="true" />
      {state === "pending" && type === "inbound" ? t("listening") : t(state)}
    </span>
  );
}
