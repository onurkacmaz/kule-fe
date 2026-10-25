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

export function StatusDot({ state, className }: { state: MonitorState; className?: string }) {
  return (
    <span className={cn("relative inline-flex size-2.5 shrink-0", className)} aria-hidden="true">
      {state === "down" ? (
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-down opacity-60 motion-reduce:hidden" />
      ) : null}
      <span className={cn("relative inline-flex size-2.5 rounded-full", dotColor[state])} />
    </span>
  );
}

const badgeTone: Record<MonitorState, string> = {
  up: "bg-up/10 text-up ring-up/20",
  degraded: "bg-degraded/15 text-foreground ring-degraded/40",
  down: "bg-down/10 text-down ring-down/25",
  pending: "bg-muted text-muted-foreground ring-border",
  paused: "bg-paused/10 text-paused ring-paused/25",
};

export function MonitorStatusBadge({ state, className }: { state: MonitorState; className?: string }) {
  const t = useTranslations("monitors.status");

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        badgeTone[state],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", dotColor[state])} aria-hidden="true" />
      {t(state)}
    </span>
  );
}
